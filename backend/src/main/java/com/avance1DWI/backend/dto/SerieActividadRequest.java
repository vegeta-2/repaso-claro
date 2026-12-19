package com.avance1DWI.backend.dto;

import com.avance1DWI.backend.entity.FrecuenciaActividad;
import com.avance1DWI.backend.entity.PrioridadActividad;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;

public record SerieActividadRequest(
        @NotBlank @Size(max = 160) String nombre,
        @Size(max = 1000) String detalle,
        @NotNull LocalTime horaInicio,
        @Min(5) @Max(1440) int duracionMinutos,
        @NotNull PrioridadActividad prioridad,
        @NotNull LocalDate fechaInicio,
        @NotNull LocalDate fechaFin,
        @NotNull FrecuenciaActividad frecuencia,
        @NotNull List<@NotNull @Min(1) @Max(7) Integer> diasSemana
) {
}
