USE organizador_repasos;

SET @agregar_fecha_siguiente_anterior = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'repasos'
    AND COLUMN_NAME = 'fecha_siguiente_anterior'
);
SET @sql = IF(@agregar_fecha_siguiente_anterior,
  'ALTER TABLE repasos ADD COLUMN fecha_siguiente_anterior DATETIME NULL',
  'SELECT 1');
PREPARE migrar_fecha_siguiente_anterior FROM @sql;
EXECUTE migrar_fecha_siguiente_anterior;
DEALLOCATE PREPARE migrar_fecha_siguiente_anterior;
