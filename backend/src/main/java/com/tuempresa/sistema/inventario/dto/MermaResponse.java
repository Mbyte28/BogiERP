package com.tuempresa.sistema.inventario.dto;

import com.tuempresa.sistema.inventario.TipoVenta;
import java.math.BigDecimal;
import java.time.Instant;

public record MermaResponse(
        Long id,
        Long productoId,
        String productoNombre,
        TipoVenta tipoVenta,
        BigDecimal cantidad,
        BigDecimal costoUnitario,
        BigDecimal total,
        String motivo,
        Instant creadoEn,
        Long usuarioId) {
}
