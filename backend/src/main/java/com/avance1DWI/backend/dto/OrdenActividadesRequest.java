package com.avance1DWI.backend.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

public record OrdenActividadesRequest(
        @NotNull LocalDate fecha,
        @NotEmpty List<@NotNull Long> actividades
) {
}
