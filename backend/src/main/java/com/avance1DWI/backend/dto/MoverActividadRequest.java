package com.avance1DWI.backend.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record MoverActividadRequest(@NotNull LocalDate fechaProgramada) {
}
