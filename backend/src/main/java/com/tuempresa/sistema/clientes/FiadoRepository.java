package com.tuempresa.sistema.clientes;

import io.quarkus.hibernate.orm.panache.PanacheRepository;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.List;
import java.time.Instant;

@ApplicationScoped
public class FiadoRepository implements PanacheRepository<Fiado> {

    public List<Fiado> listarPorDepartamento(Long departamentoId) {
        return list("departamentoId = ?1 order by creadoEn desc, id desc", departamentoId);
    }

    public List<Fiado> listarPorDepartamentoDesde(Long departamentoId, Instant desde) {
        return list("departamentoId = ?1 and creadoEn >= ?2 order by creadoEn desc, id desc",
                departamentoId, desde);
    }
}
