package com.tuempresa.sistema.dashboard.dto;

import java.math.BigDecimal;

public record ProductoMermaResponse(
        long productoId,
        String nombre,
        String imagen,
        String categoriaIcono,
        BigDecimal cantidad,
        BigDecimal merma) {
}
