USE organizador_repasos;

SET @sql = IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'temas' AND COLUMN_NAME = 'fecha_estudio') = 1,
  'ALTER TABLE temas MODIFY COLUMN fecha_estudio DATETIME NOT NULL',
  'SELECT 1'
);
PREPARE migrar_inicio_tema FROM @sql;
EXECUTE migrar_inicio_tema;
DEALLOCATE PREPARE migrar_inicio_tema;

SET @sql = IF(
  (SELECT COUNT(*) FROM INFORMATION_SCHEMA.COLUMNS
   WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'temas' AND COLUMN_NAME = 'fecha_siguiente') = 1,
  'ALTER TABLE temas MODIFY COLUMN fecha_siguiente DATETIME NULL',
  'SELECT 1'
);
PREPARE migrar_siguiente_tema FROM @sql;
EXECUTE migrar_siguiente_tema;
DEALLOCATE PREPARE migrar_siguiente_tema;

SET @agregar_fecha_programada = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'repasos' AND COLUMN_NAME = 'fecha_programada'
);
SET @sql = IF(@agregar_fecha_programada,
  'ALTER TABLE repasos ADD COLUMN fecha_programada DATETIME NULL',
  'SELECT 1');
PREPARE migrar_fecha_programada FROM @sql;
EXECUTE migrar_fecha_programada;
DEALLOCATE PREPARE migrar_fecha_programada;

UPDATE repasos
SET fecha_programada = COALESCE(fecha_programada, fecha_repaso)
WHERE fecha_programada IS NULL;

ALTER TABLE repasos MODIFY COLUMN fecha_programada DATETIME NOT NULL;

SET @agregar_fecha_real = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'repasos' AND COLUMN_NAME = 'fecha_real'
);
SET @sql = IF(@agregar_fecha_real,
  'ALTER TABLE repasos ADD COLUMN fecha_real DATETIME NULL',
  'SELECT 1');
PREPARE migrar_fecha_real FROM @sql;
EXECUTE migrar_fecha_real;
DEALLOCATE PREPARE migrar_fecha_real;

UPDATE repasos SET fecha_real = COALESCE(fecha_real, fecha_repaso)
WHERE fecha_real IS NULL AND fecha_repaso IS NOT NULL;

SET @agregar_completada = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'repasos' AND COLUMN_NAME = 'completada'
);
SET @sql = IF(@agregar_completada,
  'ALTER TABLE repasos ADD COLUMN completada BOOLEAN NOT NULL DEFAULT FALSE',
  'SELECT 1');
PREPARE migrar_completada FROM @sql;
EXECUTE migrar_completada;
DEALLOCATE PREPARE migrar_completada;

UPDATE repasos SET completada = TRUE
WHERE fecha_repaso IS NOT NULL OR respuesta IS NOT NULL;

SET @agregar_cancelada = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'repasos' AND COLUMN_NAME = 'cancelada'
);
SET @sql = IF(@agregar_cancelada,
  'ALTER TABLE repasos ADD COLUMN cancelada BOOLEAN NOT NULL DEFAULT FALSE',
  'SELECT 1');
PREPARE migrar_cancelada FROM @sql;
EXECUTE migrar_cancelada;
DEALLOCATE PREPARE migrar_cancelada;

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

ALTER TABLE repasos MODIFY COLUMN respuesta VARCHAR(24) NULL;
ALTER TABLE repasos MODIFY COLUMN fecha_repaso DATETIME NULL;
