USE organizador_repasos;

SET @agregar_orden = (
  SELECT COUNT(*) = 0
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'actividades'
    AND COLUMN_NAME = 'orden'
);
SET @sql = IF(
  @agregar_orden,
  'ALTER TABLE actividades ADD COLUMN orden INT NOT NULL DEFAULT 0',
  'SELECT 1'
);
PREPARE actualizar_orden FROM @sql;
EXECUTE actualizar_orden;
DEALLOCATE PREPARE actualizar_orden;

SET @sql = IF(
  @agregar_orden,
  'UPDATE actividades SET orden = id',
  'SELECT 1'
);
PREPARE inicializar_orden FROM @sql;
EXECUTE inicializar_orden;
DEALLOCATE PREPARE inicializar_orden;

SET @agregar_indice = (
  SELECT COUNT(*) = 0
  FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'actividades'
    AND INDEX_NAME = 'idx_actividades_fecha_orden'
);
SET @sql = IF(
  @agregar_indice,
  'CREATE INDEX idx_actividades_fecha_orden ON actividades (fecha_programada, orden)',
  'SELECT 1'
);
PREPARE actualizar_indice FROM @sql;
EXECUTE actualizar_indice;
DEALLOCATE PREPARE actualizar_indice;

CREATE TABLE IF NOT EXISTS series_actividades (
  id BIGINT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(160) NOT NULL,
  detalle VARCHAR(1000),
  hora_inicio TIME NOT NULL,
  duracion_minutos INT NOT NULL,
  prioridad VARCHAR(8) NOT NULL,
  fecha_inicio DATE NOT NULL,
  fecha_fin DATE NOT NULL,
  frecuencia VARCHAR(8) NOT NULL,
  dias_semana VARCHAR(20),
  activa BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (id),
  KEY idx_series_actividades_activas (activa, fecha_fin)
);

SET @agregar_hora_inicio = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'actividades' AND COLUMN_NAME = 'hora_inicio'
);
SET @sql = IF(@agregar_hora_inicio,
  'ALTER TABLE actividades ADD COLUMN hora_inicio TIME NOT NULL DEFAULT ''09:00:00''',
  'SELECT 1');
PREPARE migrar_hora_inicio FROM @sql;
EXECUTE migrar_hora_inicio;
DEALLOCATE PREPARE migrar_hora_inicio;

SET @agregar_duracion = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'actividades' AND COLUMN_NAME = 'duracion_minutos'
);
SET @sql = IF(@agregar_duracion,
  'ALTER TABLE actividades ADD COLUMN duracion_minutos INT NOT NULL DEFAULT 60',
  'SELECT 1');
PREPARE migrar_duracion FROM @sql;
EXECUTE migrar_duracion;
DEALLOCATE PREPARE migrar_duracion;

SET @agregar_prioridad = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'actividades' AND COLUMN_NAME = 'prioridad'
);
SET @sql = IF(@agregar_prioridad,
  'ALTER TABLE actividades ADD COLUMN prioridad VARCHAR(8) NOT NULL DEFAULT ''MEDIA''',
  'SELECT 1');
PREPARE migrar_prioridad FROM @sql;
EXECUTE migrar_prioridad;
DEALLOCATE PREPARE migrar_prioridad;

SET @agregar_serie_id = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'actividades' AND COLUMN_NAME = 'serie_id'
);
SET @sql = IF(@agregar_serie_id,
  'ALTER TABLE actividades ADD COLUMN serie_id BIGINT NULL',
  'SELECT 1');
PREPARE migrar_serie_id FROM @sql;
EXECUTE migrar_serie_id;
DEALLOCATE PREPARE migrar_serie_id;

SET @agregar_fecha_ocurrencia = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'actividades' AND COLUMN_NAME = 'fecha_ocurrencia'
);
SET @sql = IF(@agregar_fecha_ocurrencia,
  'ALTER TABLE actividades ADD COLUMN fecha_ocurrencia DATE NULL',
  'SELECT 1');
PREPARE migrar_fecha_ocurrencia FROM @sql;
EXECUTE migrar_fecha_ocurrencia;
DEALLOCATE PREPARE migrar_fecha_ocurrencia;

SET @agregar_indice_serie = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'actividades'
    AND INDEX_NAME = 'idx_actividades_serie_fecha'
);
SET @sql = IF(@agregar_indice_serie,
  'CREATE INDEX idx_actividades_serie_fecha ON actividades (serie_id, fecha_programada)',
  'SELECT 1');
PREPARE migrar_indice_serie FROM @sql;
EXECUTE migrar_indice_serie;
DEALLOCATE PREPARE migrar_indice_serie;

SET @agregar_unico_serie_fecha = (
  SELECT COUNT(*) = 0 FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'actividades'
    AND INDEX_NAME = 'uk_actividad_serie_fecha_ocurrencia'
);
SET @sql = IF(@agregar_unico_serie_fecha,
  'CREATE UNIQUE INDEX uk_actividad_serie_fecha_ocurrencia ON actividades (serie_id, fecha_ocurrencia)',
  'SELECT 1');
PREPARE migrar_unico_serie_fecha FROM @sql;
EXECUTE migrar_unico_serie_fecha;
DEALLOCATE PREPARE migrar_unico_serie_fecha;
