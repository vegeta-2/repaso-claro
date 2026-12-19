package com.avance1DWI.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CursoUpdateRequest(
        @NotBlank @Size(max = 120) String nombre,
        @Size(max = 500) String descripcion
) {
}
