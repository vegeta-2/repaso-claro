package com.avance1DWI.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public record TemaRequest(
        @NotNull Long cursoId,
        @NotBlank @Size(max = 160) String nombre,
        @Size(max = 2000) String notas,
        @NotNull LocalDateTime fechaEstudio
) {
}
