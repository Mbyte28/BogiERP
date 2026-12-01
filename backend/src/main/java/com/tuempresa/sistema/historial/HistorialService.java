package com.tuempresa.sistema.historial;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.tuempresa.sistema.caja.CajaService;
import com.tuempresa.sistema.caja.dto.CajaResumenResponse;
import com.tuempresa.sistema.historial.dto.HistorialCajaDetalleResponse;
import com.tuempresa.sistema.historial.dto.HistorialCajaPageResponse;
import com.tuempresa.sistema.historial.dto.HistorialCajaResponse;
import com.tuempresa.sistema.venta.dto.VentaResponse;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.time.DayOfWeek;
import java.time.temporal.TemporalAdjusters;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.Locale;

@ApplicationScoped
public class HistorialService {

    private static final ZoneId ZONA = ZoneId.of("America/Lima");
    private static final DateTimeFormatter FECHA_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")
            .withZone(ZONA);
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(ZONA);

    @Inject
    HistorialRepository cajas;

    @Inject
    CajaService cajaService;

    @Inject
    EntityManager entityManager;

    @Transactional
    public HistorialCajaPageResponse listar(int page, int size, String periodo, String mes) {
        YearMonth mesSeleccionado = mes == null || mes.isBlank()
                ? YearMonth.now(ZONA)
                : parsearMes(mes);
        Instant inicioMes = mesSeleccionado.atDay(1).atStartOfDay(ZONA).toInstant();
        Instant finMes = mesSeleccionado.plusMonths(1).atDay(1).atStartOfDay(ZONA).toInstant();

        Instant desde = inicioMes;
        Instant hasta = finMes;
        if ("semana".equalsIgnoreCase(periodo)) {
            Instant ultimaCerrada = aInstant(cajas.ultimaCerradaEntre(inicioMes, finMes));
            if (ultimaCerrada == null) {
                return new HistorialCajaPageResponse(List.of(), 0, page, size);
            }
            ZonedDateTime inicioSemana = ultimaCerrada.atZone(ZONA)
                    .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            desde = inicioSemana.toLocalDate().atStartOfDay(ZONA).toInstant();
            hasta = desde.atZone(ZONA).plusDays(7).toInstant();
        } else if (!"mes".equalsIgnoreCase(periodo)) {
            throw com.tuempresa.sistema.common.error.Errores.badRequest("El periodo del historial no es válido");
        }

        List<Object[]> filas = cajas.listarEntre(desde, hasta, page, size);
        List<HistorialCajaResponse> items = filas.stream()
                .map(this::aResumen)
                .toList();
        return new HistorialCajaPageResponse(items, cajas.contarEntre(desde, hasta), page, size);
    }

    @Transactional
    public HistorialCajaDetalleResponse detalle(Long id) {
        CajaResumenResponse resumen = cajaService.resumen(id);
        List<VentaResponse> ventas = cajaService.ventas(id);
        return new HistorialCajaDetalleResponse(resumen, ventas);
    }

    @Transactional
    public byte[] reporteVentasCaja(Long id) {
        @SuppressWarnings("unchecked")
        List<Object[]> cajasCerradas = entityManager.createNativeQuery(
                "select id, cerrada_en from caja where id = :id and cerrada_en is not null")
                .setParameter("id", id)
                .getResultList();
        if (cajasCerradas.isEmpty()) {
            throw com.tuempresa.sistema.common.error.Errores.notFound("La caja no existe o aún está abierta");
        }
        List<Object[]> ventas = ventasDeCajas("c.id = :id", "id", id);
        return crearPdf("Caja #" + id, cajasCerradas, ventas);
    }

    @Transactional
    public byte[] reporteVentasMes(String mes) {
        YearMonth periodo = parsearMes(mes);
        Instant desde = periodo.atDay(1).atStartOfDay(ZONA).toInstant();
        Instant hasta = periodo.plusMonths(1).atDay(1).atStartOfDay(ZONA).toInstant();

        @SuppressWarnings("unchecked")
        List<Object[]> cajasCerradas = entityManager.createNativeQuery(
                "select id, cerrada_en from caja where cerrada_en >= :desde and cerrada_en < :hasta "
                        + "order by cerrada_en, id")
                .setParameter("desde", desde)
                .setParameter("hasta", hasta)
                .getResultList();

        List<Object[]> ventas = ventasDeCajas("c.cerrada_en >= :desde and c.cerrada_en < :hasta",
                "desde", desde, "hasta", hasta);

        try {
            return crearPdf("Cajas cerradas durante " + periodo, cajasCerradas, ventas);
        } catch (DocumentException ex) {
            throw new IllegalStateException("No se pudo generar el reporte PDF", ex);
        }
    }

    private List<Object[]> ventasDeCajas(String filtro, Object... parametros) {
        String sql = "select c.id, c.cerrada_en, v.id, v.creado_en, v.metodo_pago, "
                + "coalesce(v.medio_transferencia, ''), v.total, "
                + "coalesce(string_agg(vi.nombre_producto || ' x ' || "
                + "case when vi.tipo_venta = 'UNIDAD' then trim(to_char(vi.cantidad, 'FM999999990')) "
                + "else trim(to_char(vi.cantidad, 'FM999999990.###')) end || "
                + "case when vi.tipo_venta = 'UNIDAD' then ' unidades' else ' kilos' end, ', ' "
                + "order by vi.id), '') "
                + "from caja c join venta v on v.caja_id = c.id "
                + "left join venta_item vi on vi.venta_id = v.id "
                + "where " + filtro + " "
                + "group by c.id, c.cerrada_en, v.id, v.creado_en, v.metodo_pago, "
                + "v.medio_transferencia, v.total "
                + "order by c.cerrada_en, c.id, v.creado_en, v.id";
        var consulta = entityManager.createNativeQuery(sql);
        for (int i = 0; i < parametros.length; i += 2) {
            consulta.setParameter((String) parametros[i], parametros[i + 1]);
        }
        @SuppressWarnings("unchecked")
        List<Object[]> resultado = consulta.getResultList();
        return resultado;
    }

    private YearMonth parsearMes(String mes) {
        try {
            return YearMonth.parse(mes);
        } catch (DateTimeParseException | NullPointerException ex) {
            throw com.tuempresa.sistema.common.error.Errores.badRequest("El mes del reporte no es válido");
        }
    }

    private byte[] crearPdf(String periodo, List<Object[]> cajasCerradas, List<Object[]> ventas)
            throws DocumentException {
        ByteArrayOutputStream salida = new ByteArrayOutputStream();
        Document documento = new Document(PageSize.A4.rotate(), 24, 24, 28, 28);
        PdfWriter.getInstance(documento, salida);
        documento.open();

        Font titulo = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 16, new Color(31, 41, 55));
        Font normal = FontFactory.getFont(FontFactory.HELVETICA, 9, new Color(55, 65, 81));
        Font encabezado = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, Color.WHITE);
        documento.add(new Paragraph("Reporte de ventas", titulo));
        documento.add(new Paragraph(periodo + " · Generado el "
                + FECHA_HORA.format(Instant.now()), normal));
        documento.add(new Paragraph("Cajas cerradas: " + cajasCerradas.size() + " · Ventas: " + ventas.size(), normal));

        BigDecimal total = ventas.stream()
                .map(fila -> (BigDecimal) fila[6])
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        documento.add(new Paragraph("Total vendido: S/ " + total.setScale(2), normal));
        documento.add(new Paragraph(" ", normal));

        PdfPTable tabla = new PdfPTable(new float[] { 0.55f, 0.9f, 0.9f, 0.75f, 1.5f, 0.8f });
        tabla.setWidthPercentage(100);
        String[] columnas = { "Caja", "Cierre", "Venta", "Hora", "Productos", "Total" };
        for (String columna : columnas) {
            PdfPCell celda = new PdfPCell(new Phrase(columna, encabezado));
            celda.setBackgroundColor(new Color(37, 99, 235));
            celda.setPadding(6);
            tabla.addCell(celda);
        }

        for (Object[] fila : ventas) {
            tabla.addCell(celda(String.valueOf(((Number) fila[0]).longValue()), normal));
            tabla.addCell(celda(FECHA.format(aInstant(fila[1])), normal));
            tabla.addCell(celda("#" + ((Number) fila[2]).longValue(), normal));
            tabla.addCell(celda(FECHA_HORA.format(aInstant(fila[3])).substring(11), normal));
            tabla.addCell(celda(String.valueOf(fila[7]), normal));
            tabla.addCell(celda("S/ " + ((BigDecimal) fila[6]).setScale(2), normal));
        }

        if (ventas.isEmpty()) {
            PdfPCell vacio = new PdfPCell(new Phrase("No hubo ventas en las cajas cerradas de este mes.", normal));
            vacio.setColspan(columnas.length);
            vacio.setPadding(8);
            tabla.addCell(vacio);
        }
        documento.add(tabla);
        documento.close();
        return salida.toByteArray();
    }

    private PdfPCell celda(String texto, Font fuente) {
        PdfPCell celda = new PdfPCell(new Phrase(texto, fuente));
        celda.setPadding(5);
        return celda;
    }

    private HistorialCajaResponse aResumen(Object[] fila) {
        Object abierta = fila[3];
        boolean estaAbierta = abierta instanceof Boolean bandera
                ? bandera
                : Boolean.parseBoolean(String.valueOf(abierta));
        return new HistorialCajaResponse(
                ((Number) fila[0]).longValue(),
                aInstant(fila[1]),
                fila[2] == null ? null : aInstant(fila[2]),
                estaAbierta,
                aEntero(fila[4]),
                aDecimal(fila[5]),
                aDecimal(fila[6]),
                aDecimal(fila[7]),
                aDecimal(fila[8]),
                aDecimal(fila[9]),
                aEntero(fila[10]),
                aDecimal(fila[11]),
                aEntero(fila[12]));
    }

    private BigDecimal aDecimal(Object valor) {
        return valor instanceof BigDecimal decimal ? decimal : new BigDecimal(String.valueOf(valor));
    }

    private long aEntero(Object valor) {
        return valor == null ? 0 : ((Number) valor).longValue();
    }

    private Instant aInstant(Object valor) {
        if (valor == null) return null;
        if (valor instanceof Instant instant) {
            return instant;
        }
        if (valor instanceof Timestamp marcaTiempo) {
            return marcaTiempo.toInstant();
        }
        if (valor instanceof OffsetDateTime fecha) {
            return fecha.toInstant();
        }
        return Instant.parse(String.valueOf(valor));
    }
}
