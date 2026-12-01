-- Índices para los filtros más usados por historial, dashboard y envíos.
CREATE INDEX idx_caja_cerrada_en
  ON caja(cerrada_en DESC)
  WHERE cerrada_en IS NOT NULL;

CREATE INDEX idx_venta_caja_creado_en
  ON venta(caja_id, creado_en DESC);

CREATE INDEX idx_fiado_departamento_creado_en
  ON fiado(departamento_id, creado_en DESC);
