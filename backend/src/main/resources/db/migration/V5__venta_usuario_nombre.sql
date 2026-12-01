ALTER TABLE venta ADD COLUMN usuario_nombre VARCHAR(60);

UPDATE venta v
SET usuario_nombre = u.username
FROM usuario u
WHERE u.id = v.usuario_id;

ALTER TABLE venta ALTER COLUMN usuario_nombre SET NOT NULL;
