package com.tuempresa.sistema.historial;

import com.tuempresa.sistema.caja.Caja;
import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.List;
import java.time.Instant;

@ApplicationScoped
public class HistorialRepository implements PanacheRepository<Caja> {

    private static final String COLUMNAS = "caja_id, abierta_en, cerrada_en, abierta, "
            + "total_ventas, total_dinero, total_efectivo, total_transferencia, "
            + "total_unidades, total_kilos, total_lineas, ganancia, items_sin_costo";

    @SuppressWarnings("unchecked")
    public List<Object[]> listar(int page, int size) {
        return getEntityManager()
                .createNativeQuery("select " + COLUMNAS + " from v_caja_resumen "
                        + "order by abierta_en desc, caja_id desc")
                .setFirstResult(page * size)
                .setMaxResults(size)
                .getResultList();
    }

    @SuppressWarnings("unchecked")
    public List<Object[]> listarDesde(Instant desde, int page, int size) {
        return getEntityManager()
                .createNativeQuery("select " + COLUMNAS + " from v_caja_resumen "
                        + "where abierta_en >= :desde "
                        + "order by abierta_en desc, caja_id desc")
                .setParameter("desde", desde)
                .setFirstResult(page * size)
                .setMaxResults(size)
                .getResultList();
    }

    public long contarDesde(Instant desde) {
        return ((Number) getEntityManager()
                .createNativeQuery("select count(*) from caja where abierta_en >= :desde")
                .setParameter("desde", desde)
                .getSingleResult()).longValue();
    }

    @SuppressWarnings("unchecked")
    public List<Object[]> listarEntre(Instant desde, Instant hasta, int page, int size) {
        return getEntityManager()
                .createNativeQuery("select " + COLUMNAS + " from v_caja_resumen "
                        + "where abierta_en >= :desde and abierta_en < :hasta "
                        + "order by abierta_en desc, caja_id desc")
                .setParameter("desde", desde)
                .setParameter("hasta", hasta)
                .setFirstResult(page * size)
                .setMaxResults(size)
                .getResultList();
    }

    public long contarEntre(Instant desde, Instant hasta) {
        return ((Number) getEntityManager()
                .createNativeQuery("select count(*) from caja where abierta_en >= :desde and abierta_en < :hasta")
                .setParameter("desde", desde)
                .setParameter("hasta", hasta)
                .getSingleResult()).longValue();
    }

    public Object ultimaCerradaEntre(Instant desde, Instant hasta) {
        return getEntityManager()
                .createNativeQuery("select max(cerrada_en) from caja "
                        + "where cerrada_en >= :desde and cerrada_en < :hasta")
                .setParameter("desde", desde)
                .setParameter("hasta", hasta)
                .getSingleResult();
    }
}
