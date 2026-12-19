USE organizador_repasos;

-- Los repasos nuevos quedan pendientes y no tienen respuesta hasta que se realizan.
-- Se puede ejecutar más de una vez; no modifica los repasos ya guardados.
ALTER TABLE repasos MODIFY COLUMN respuesta VARCHAR(24) NULL;
