package com.avance1DWI.backend.dto;

import jakarta.validation.constraints.NotNull;

public record ActividadEstadoRequest(@NotNull Boolean completada) {
}
