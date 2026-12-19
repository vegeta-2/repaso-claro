package com.avance1DWI.backend.dto;

import com.avance1DWI.backend.repasos.RespuestaRecuerdo;

import java.time.LocalDateTime;

public record RepasoResponse(
        Long id,
        LocalDateTime fechaProgramada,
        LocalDateTime fechaReal,
        RespuestaRecuerdo respuesta,
        int intervaloDias,
        boolean completada,
        boolean cancelada
) {
}
