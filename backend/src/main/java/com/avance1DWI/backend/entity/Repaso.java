package com.avance1DWI.backend.entity;

import com.avance1DWI.backend.repasos.RespuestaRecuerdo;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "repasos")
public class Repaso {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tema_id", nullable = false)
    private Tema tema;

    @Enumerated(EnumType.STRING)
    @Column(length = 24)
    private RespuestaRecuerdo respuesta;

    @Column(name = "fecha_repaso")
    private LocalDateTime fechaRepaso;

    @Column(name = "fecha_programada", nullable = false)
    private LocalDateTime fechaProgramada;

    @Column(name = "fecha_real")
    private LocalDateTime fechaReal;

    @Column(name = "fecha_siguiente_anterior")
    private LocalDateTime fechaSiguienteAnterior;

    @Column(name = "intervalo_dias", nullable = false)
    private int intervaloDias;

    @Column(nullable = false)
    private boolean completada;

    @Column(nullable = false)
    private boolean cancelada;

    public Repaso() {
    }

    public Repaso(Tema tema, RespuestaRecuerdo respuesta, LocalDateTime fechaRepaso, int intervaloDias) {
        this.tema = tema;
        this.respuesta = respuesta;
        this.fechaRepaso = fechaRepaso;
        this.fechaProgramada = fechaRepaso;
        this.fechaReal = fechaRepaso;
        this.intervaloDias = intervaloDias;
        this.completada = respuesta != null;
    }

    public Repaso(Tema tema, LocalDateTime fechaProgramada, int intervaloDias) {
        this.tema = tema;
        this.fechaProgramada = fechaProgramada;
        this.intervaloDias = intervaloDias;
        this.completada = false;
        this.cancelada = false;
    }

    public Long getId() {
        return id;
    }

    public Tema getTema() {
        return tema;
    }

    public RespuestaRecuerdo getRespuesta() {
        return respuesta;
    }

    public LocalDateTime getFechaRepaso() {
        return fechaRepaso;
    }

    public int getIntervaloDias() {
        return intervaloDias;
    }

    public LocalDateTime getFechaProgramada() { return fechaProgramada; }
    public LocalDateTime getFechaReal() { return fechaReal; }
    public boolean isCompletada() { return completada; }
    public boolean isCancelada() { return cancelada; }
    public LocalDateTime getFechaSiguienteAnterior() { return fechaSiguienteAnterior; }

    public void completar(
            RespuestaRecuerdo respuesta,
            LocalDateTime fechaReal,
            int intervaloDias,
            LocalDateTime fechaSiguienteAnterior
    ) {
        this.respuesta = respuesta;
        this.fechaReal = fechaReal;
        this.fechaRepaso = fechaReal;
        this.intervaloDias = intervaloDias;
        this.fechaSiguienteAnterior = fechaSiguienteAnterior;
        this.completada = true;
        this.cancelada = false;
    }

    public void marcarHecho(RespuestaRecuerdo respuesta, LocalDateTime fechaReal) {
        this.respuesta = respuesta;
        this.fechaReal = fechaReal;
        this.fechaRepaso = fechaReal;
        this.completada = true;
        this.cancelada = false;
    }

    public void reabrir() {
        this.respuesta = null;
        this.fechaReal = null;
        this.fechaRepaso = null;
        this.completada = false;
        this.cancelada = false;
    }

    public void limpiarFechaSiguienteAnterior() {
        this.fechaSiguienteAnterior = null;
    }

    public void mover(LocalDateTime nuevaFecha) {
        if (completada) throw new IllegalStateException("No se puede mover un repaso completado.");
        this.fechaProgramada = nuevaFecha;
        this.cancelada = false;
    }

    public void cancelar() {
        if (completada) throw new IllegalStateException("No se puede cancelar un repaso completado.");
        this.cancelada = true;
    }
}
