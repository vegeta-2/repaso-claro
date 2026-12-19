package com.avance1DWI.backend.entity;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "series_actividades")
public class SerieActividad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 160)
    private String nombre;

    @Column(length = 1000)
    private String detalle;

    @Column(name = "hora_inicio", nullable = false)
    private LocalTime horaInicio;

    @Column(name = "duracion_minutos", nullable = false)
    private int duracionMinutos;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 8)
    private PrioridadActividad prioridad;

    @Column(name = "fecha_inicio", nullable = false)
    private LocalDate fechaInicio;

    @Column(name = "fecha_fin", nullable = false)
    private LocalDate fechaFin;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 8)
    private FrecuenciaActividad frecuencia;

    @Column(name = "dias_semana", length = 20)
    private String diasSemana;

    @Column(nullable = false)
    private boolean activa = true;

    public SerieActividad() {
    }

    public SerieActividad(
            String nombre,
            String detalle,
            LocalTime horaInicio,
            int duracionMinutos,
            PrioridadActividad prioridad,
            LocalDate fechaInicio,
            LocalDate fechaFin,
            FrecuenciaActividad frecuencia,
            String diasSemana
    ) {
        this.nombre = nombre;
        this.detalle = detalle;
        this.horaInicio = horaInicio;
        this.duracionMinutos = duracionMinutos;
        this.prioridad = prioridad;
        this.fechaInicio = fechaInicio;
        this.fechaFin = fechaFin;
        this.frecuencia = frecuencia;
        this.diasSemana = diasSemana;
        this.activa = true;
    }

    public void actualizar(
            String nombre,
            String detalle,
            LocalTime horaInicio,
            int duracionMinutos,
            PrioridadActividad prioridad,
            LocalDate fechaInicio,
            LocalDate fechaFin,
            FrecuenciaActividad frecuencia,
            String diasSemana
    ) {
        this.nombre = nombre;
        this.detalle = detalle;
        this.horaInicio = horaInicio;
        this.duracionMinutos = duracionMinutos;
        this.prioridad = prioridad;
        this.fechaInicio = fechaInicio;
        this.fechaFin = fechaFin;
        this.frecuencia = frecuencia;
        this.diasSemana = diasSemana;
        this.activa = true;
    }

    public void cancelar() {
        this.activa = false;
    }

    public Long getId() { return id; }
    public String getNombre() { return nombre; }
    public String getDetalle() { return detalle; }
    public LocalTime getHoraInicio() { return horaInicio; }
    public int getDuracionMinutos() { return duracionMinutos; }
    public PrioridadActividad getPrioridad() { return prioridad; }
    public LocalDate getFechaInicio() { return fechaInicio; }
    public LocalDate getFechaFin() { return fechaFin; }
    public FrecuenciaActividad getFrecuencia() { return frecuencia; }
    public String getDiasSemana() { return diasSemana; }
    public boolean isActiva() { return activa; }
}
