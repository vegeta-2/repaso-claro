package com.avance1DWI.backend.repasos;

public final class IntervaloRepaso {

    private static final int[] INTERVALOS = {1, 3, 7, 14, 30, 60, 90};

    private IntervaloRepaso() {
    }

    public static int calcular(int intervaloActual, RespuestaRecuerdo respuesta) {
        int posicion = 0;
        int intervalo = Math.max(1, intervaloActual);
        for (int i = 0; i < INTERVALOS.length; i++) {
            if (INTERVALOS[i] <= intervalo) posicion = i;
        }
        return switch (respuesta) {
            case NO_RECORDO -> 1;
            case CON_DUDA -> intervalo;
            case BIEN -> INTERVALOS[Math.min(posicion + 1, INTERVALOS.length - 1)];
            case FACIL -> INTERVALOS[Math.min(posicion + 2, INTERVALOS.length - 1)];
        };
    }
}
