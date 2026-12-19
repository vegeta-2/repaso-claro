package com.avance1DWI.backend.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import com.avance1DWI.backend.entity.PrioridadActividad;

public record ActividadResponse(
        Long id,
        String nombre,
        String detalle,
        LocalDate fechaProgramada,
        int orden,
        boolean completada,
        LocalTime horaInicio,
        int duracionMinutos,
        PrioridadActividad prioridad,
        Long serieId
) {
}
