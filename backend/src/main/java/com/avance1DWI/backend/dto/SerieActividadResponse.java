package com.avance1DWI.backend.dto;

import com.avance1DWI.backend.entity.FrecuenciaActividad;
import com.avance1DWI.backend.entity.PrioridadActividad;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record SerieActividadResponse(
        Long id,
        String nombre,
        String detalle,
        LocalTime horaInicio,
        int duracionMinutos,
        PrioridadActividad prioridad,
        LocalDate fechaInicio,
        LocalDate fechaFin,
        FrecuenciaActividad frecuencia,
        List<Integer> diasSemana,
        boolean activa
) {
}
