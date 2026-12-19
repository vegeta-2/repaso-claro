package com.avance1DWI.backend.entity;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(
        name = "actividades",
        uniqueConstraints = @UniqueConstraint(
                name = "uk_actividad_serie_fecha_ocurrencia",
                columnNames = {"serie_id", "fecha_ocurrencia"}
        )
)
public class Actividad {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 160)
    private String nombre;

    @Column(length = 1000)
    private String detalle;

    @Column(name = "fecha_programada", nullable = false)
    private LocalDate fechaProgramada;

    @Column(nullable = false)
    private int orden;

    @Column(name = "hora_inicio", nullable = false)
    private LocalTime horaInicio;

    @Column(name = "duracion_minutos", nullable = false)
    private int duracionMinutos;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 8)
    private PrioridadActividad prioridad;

    @Column(name = "serie_id")
    private Long serieId;

    @Column(name = "fecha_ocurrencia")
    private LocalDate fechaOcurrencia;

    @Column(nullable = false)
    private boolean completada;

    public Actividad() {
    }

    public Actividad(
            String nombre,
            String detalle,
            LocalDate fechaProgramada,
            int orden,
            LocalTime horaInicio,
            int duracionMinutos,
            PrioridadActividad prioridad
    ) {
        this.nombre = nombre;
        this.detalle = detalle;
        this.fechaProgramada = fechaProgramada;
        this.orden = orden;
        this.horaInicio = horaInicio;
        this.duracionMinutos = duracionMinutos;
        this.prioridad = prioridad;
    }

    public void setCompletada(boolean completada) {
        this.completada = completada;
    }

    public void setOrden(int orden) {
        this.orden = orden;
    }

    public void moverA(LocalDate fecha, int nuevoOrden) {
        this.fechaProgramada = fecha;
        this.orden = nuevoOrden;
    }

    public void actualizarHoraInicio(LocalTime horaInicio) {
        this.horaInicio = horaInicio;
    }

    public void setSerie(Long serieId, LocalDate fechaOcurrencia) {
        this.serieId = serieId;
        this.fechaOcurrencia = fechaOcurrencia;
    }

    public void actualizarDesdeSerie(SerieActividad serie) {
        this.nombre = serie.getNombre();
        this.detalle = serie.getDetalle();
        this.horaInicio = serie.getHoraInicio();
        this.duracionMinutos = serie.getDuracionMinutos();
        this.prioridad = serie.getPrioridad();
    }

    public Long getId() {
        return id;
    }

    public String getNombre() {
        return nombre;
    }

    public String getDetalle() {
        return detalle;
    }

    public LocalDate getFechaProgramada() {
        return fechaProgramada;
    }

    public int getOrden() {
        return orden;
    }

    public LocalTime getHoraInicio() {
        return horaInicio;
    }

    public int getDuracionMinutos() {
        return duracionMinutos;
    }

    public PrioridadActividad getPrioridad() {
        return prioridad;
    }

    public Long getSerieId() {
        return serieId;
    }

    public LocalDate getFechaOcurrencia() {
        return fechaOcurrencia;
    }

    public boolean isCompletada() {
        return completada;
    }
}
