package com.avance1DWI.backend.dto;

import com.avance1DWI.backend.repasos.RespuestaRecuerdo;
import jakarta.validation.constraints.NotNull;

public record RepasoEstadoRequest(
        @NotNull Boolean completada,
        RespuestaRecuerdo respuesta
) {
}
