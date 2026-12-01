CREATE TABLE lote_inventario (
  id                 BIGSERIAL PRIMARY KEY,
  producto_id        BIGINT NOT NULL REFERENCES producto(id) ON DELETE CASCADE,
  cantidad_inicial   NUMERIC(12,3) NOT NULL CHECK (cantidad_inicial > 0),
  cantidad_restante   NUMERIC(12,3) NOT NULL CHECK (cantidad_restante >= 0),
  fecha_vencimiento  DATE,
  costo_unitario     NUMERIC(12,2) CHECK (costo_unitario >= 0),
  usuario_id         BIGINT REFERENCES usuario(id),
  creado_en          TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT ck_lote_cantidad CHECK (cantidad_restante <= cantidad_inicial)
);
CREATE INDEX idx_lote_consumo ON lote_inventario(producto_id, fecha_vencimiento, creado_en);
CREATE INDEX idx_lote_vencimiento ON lote_inventario(fecha_vencimiento)
  WHERE fecha_vencimiento IS NOT NULL AND cantidad_restante > 0;

INSERT INTO lote_inventario (producto_id, cantidad_inicial, cantidad_restante,
                             fecha_vencimiento, costo_unitario, creado_en)
SELECT id, stock, stock, fecha_vencimiento, costo_actual, creado_en
FROM producto
WHERE stock > 0;
