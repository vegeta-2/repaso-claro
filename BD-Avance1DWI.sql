CREATE DATABASE IF NOT EXISTS organizador_repasos
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE organizador_repasos;

CREATE TABLE IF NOT EXISTS cursos (
  id BIGINT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(120) NOT NULL,
  descripcion VARCHAR(500),
  PRIMARY KEY (id),
  UNIQUE KEY uk_cursos_nombre (nombre)
);

CREATE TABLE IF NOT EXISTS temas (
  id BIGINT NOT NULL AUTO_INCREMENT,
  curso_id BIGINT NOT NULL,
  nombre VARCHAR(160) NOT NULL,
  notas VARCHAR(2000),
  fecha_estudio DATETIME NOT NULL,
  fecha_siguiente DATETIME,
  intervalo_dias INT NOT NULL DEFAULT 1,
  cantidad_repasos INT NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_temas_curso (curso_id),
  KEY idx_temas_fecha_siguiente (fecha_siguiente),
  CONSTRAINT fk_temas_curso
    FOREIGN KEY (curso_id) REFERENCES cursos (id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS repasos (
  id BIGINT NOT NULL AUTO_INCREMENT,
  tema_id BIGINT NOT NULL,
  respuesta VARCHAR(24),
  fecha_repaso DATETIME,
  fecha_programada DATETIME NOT NULL,
  fecha_real DATETIME,
  fecha_siguiente_anterior DATETIME,
  intervalo_dias INT NOT NULL,
  completada BOOLEAN NOT NULL DEFAULT FALSE,
  cancelada BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id),
  KEY idx_repasos_tema (tema_id),
  CONSTRAINT fk_repasos_tema
    FOREIGN KEY (tema_id) REFERENCES temas (id)
    ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS actividades (
  id BIGINT NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(160) NOT NULL,
  detalle VARCHAR(1000),
  fecha_programada DATE NOT NULL,
  orden INT NOT NULL DEFAULT 0,
  hora_inicio TIME NOT NULL DEFAULT '09:00:00',
  duracion_minutos INT NOT NULL DEFAULT 60,
  prioridad VARCHAR(8) NOT NULL DEFAULT 'MEDIA',
  serie_id BIGINT,
  fecha_ocurrencia DATE,
  completada BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id),
  UNIQUE KEY uk_actividad_serie_fecha_ocurrencia (serie_id, fecha_ocurrencia),
  KEY idx_actividades_fecha_orden (fecha_programada, orden),
  KEY idx_actividades_serie_fecha (serie_id, fecha_programada)
);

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
