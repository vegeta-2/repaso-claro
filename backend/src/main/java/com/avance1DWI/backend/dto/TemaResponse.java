package com.avance1DWI.backend.dto;

import java.time.LocalDateTime;
import com.avance1DWI.backend.repasos.RespuestaRecuerdo;

public record TemaResponse(
        Long id,
        Long cursoId,
        String cursoNombre,
        String nombre,
        String notas,
        LocalDateTime fechaEstudio,
        LocalDateTime fechaSiguiente,
        int intervaloDias,
        int cantidadRepasos,
        LocalDateTime fechaUltimoRepaso,
        RespuestaRecuerdo ultimaRespuesta
) {
}
