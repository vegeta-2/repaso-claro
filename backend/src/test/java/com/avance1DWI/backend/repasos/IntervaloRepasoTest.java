package com.avance1DWI.backend.repasos;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class IntervaloRepasoTest {

    @Test
    void recordarConDudaConservaElIntervaloParaReforzarlo() {
        assertEquals(1, IntervaloRepaso.calcular(1, RespuestaRecuerdo.CON_DUDA));
        assertEquals(14, IntervaloRepaso.calcular(14, RespuestaRecuerdo.CON_DUDA));
    }

    @Test
    void recordarBienAvanzaUnPasoEnLaGuiaDeIntervalos() {
        assertEquals(3, IntervaloRepaso.calcular(1, RespuestaRecuerdo.BIEN));
        assertEquals(14, IntervaloRepaso.calcular(7, RespuestaRecuerdo.BIEN));
    }

    @Test
    void recordarFacilAvanzaDosPasosSinSuperarElLimite() {
        assertEquals(7, IntervaloRepaso.calcular(1, RespuestaRecuerdo.FACIL));
        assertEquals(90, IntervaloRepaso.calcular(60, RespuestaRecuerdo.FACIL));
    }

    @Test
    void noRecordarReiniciaElIntervalo() {
        assertEquals(1, IntervaloRepaso.calcular(30, RespuestaRecuerdo.NO_RECORDO));
    }

    @Test
    void intervaloDesconocidoUsaElPuntoDeLaGuiaMasCercano() {
        assertEquals(14, IntervaloRepaso.calcular(10, RespuestaRecuerdo.BIEN));
    }
}
