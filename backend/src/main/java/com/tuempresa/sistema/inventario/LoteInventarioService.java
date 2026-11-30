package com.tuempresa.sistema.inventario;

import com.tuempresa.sistema.common.security.UsuarioActual;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import io.quarkus.scheduler.Scheduled;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@ApplicationScoped
public class LoteInventarioService {
    @Inject EntityManager entityManager;
    @Inject UsuarioActual usuarioActual;

    public void registrarIngreso(Producto producto, BigDecimal cantidad, LocalDate vencimiento,
            BigDecimal costo) {
        LoteInventario lote = new LoteInventario();
        lote.productoId = producto.id;
        lote.cantidadInicial = cantidad;
        lote.cantidadRestante = cantidad;
        lote.fechaVencimiento = vencimiento;
        lote.costoUnitario = costo;
        lote.usuarioId = usuarioActual.id();
        entityManager.persist(lote);
    }

    public void consumir(Producto producto, BigDecimal cantidad) {
        List<LoteInventario> lotes = entityManager.createQuery(
                "from LoteInventario l where l.productoId = :producto and l.cantidadRestante > 0 "
                        + "order by case when l.fechaVencimiento is null then 1 else 0 end, "
                        + "l.fechaVencimiento, l.creadoEn, l.id", LoteInventario.class)
                .setParameter("producto", producto.id)
                .getResultList();
        BigDecimal pendiente = cantidad;
        for (LoteInventario lote : lotes) {
            if (pendiente.signum() <= 0) break;
            BigDecimal usado = pendiente.min(lote.cantidadRestante);
            lote.cantidadRestante = lote.cantidadRestante.subtract(usado);
            pendiente = pendiente.subtract(usado);
        }
        if (pendiente.signum() > 0) {
            throw new IllegalStateException("El stock por lotes no está sincronizado");
        }
    }

    @Scheduled(every = "1h")
    @Transactional
    public void procesarVencidosProgramado() {
        procesarVencidos();
    }

    @Transactional
    public void procesarVencidos() {
        List<LoteInventario> vencidos = entityManager.createQuery(
                "from LoteInventario l where l.cantidadRestante > 0 and l.fechaVencimiento <= :hoy "
                        + "order by l.fechaVencimiento, l.id", LoteInventario.class)
                .setParameter("hoy", LocalDate.now(ZoneId.of("America/Lima")))
                .getResultList();
        for (LoteInventario lote : vencidos) {
            Producto producto = entityManager.find(Producto.class, lote.productoId);
            if (producto == null || !producto.activo) continue;
            BigDecimal cantidad = lote.cantidadRestante;
            Merma merma = new Merma();
            merma.productoId = producto.id;
            merma.cantidad = cantidad;
            merma.costoUnitario = lote.costoUnitario;
            merma.motivo = "VENCIMIENTO";
            merma.usuarioId = null;
            entityManager.persist(merma);
            lote.cantidadRestante = BigDecimal.ZERO;
            producto.stock = producto.stock.subtract(cantidad).max(BigDecimal.ZERO);
            entityManager.flush();
            MovimientoStock movimiento = new MovimientoStock();
            movimiento.productoId = producto.id;
            movimiento.tipo = "MERMA";
            movimiento.cantidad = cantidad.negate();
            movimiento.referenciaId = merma.id;
            movimiento.usuarioId = null;
            entityManager.persist(movimiento);
        }
    }
}
