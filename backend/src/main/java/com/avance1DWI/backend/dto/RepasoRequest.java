package com.avance1DWI.backend.dto;

import com.avance1DWI.backend.repasos.RespuestaRecuerdo;
import jakarta.validation.constraints.NotNull;

public record RepasoRequest(
        @NotNull RespuestaRecuerdo respuesta,
        Long repasoId
) {
    public RepasoRequest(RespuestaRecuerdo respuesta) {
        this(respuesta, null);
    }
}
