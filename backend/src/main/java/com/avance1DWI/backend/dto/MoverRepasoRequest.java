package com.avance1DWI.backend.dto;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public record MoverRepasoRequest(@NotNull LocalDateTime fechaProgramada) {
}
