package com.avance1DWI.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalTime;
import com.avance1DWI.backend.entity.PrioridadActividad;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record ActividadRequest(
        @NotBlank @Size(max = 160) String nombre,
        @Size(max = 1000) String detalle,
        @NotNull LocalDate fechaProgramada,
        @NotNull LocalTime horaInicio,
        @Min(5) @Max(1440) int duracionMinutos,
        @NotNull PrioridadActividad prioridad
) {
}
