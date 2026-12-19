package com.avance1DWI.backend.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;

public record HorarioActividadRequest(
        @NotNull Long id,
        @NotNull LocalTime horaInicio
) {
}
