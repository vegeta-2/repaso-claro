package com.avance1DWI.backend.entity;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "temas")
public class Tema {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "curso_id", nullable = false)
    private Curso curso;

    @Column(nullable = false, length = 160)
    private String nombre;

    @Column(length = 2000)
    private String notas;

    @Column(name = "fecha_estudio", nullable = false)
    private LocalDateTime fechaEstudio;

    @Column(name = "fecha_siguiente")
    private LocalDateTime fechaSiguiente;

    @Column(name = "intervalo_dias", nullable = false)
    private int intervaloDias = 1;

    @Column(name = "cantidad_repasos", nullable = false)
    private int cantidadRepasos;

    @OneToMany(mappedBy = "tema", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Repaso> repasos = new ArrayList<>();

    public Tema() {
    }

    public Tema(Curso curso, String nombre, String notas, LocalDateTime fechaEstudio) {
        this.curso = curso;
        this.nombre = nombre;
        this.notas = notas;
        this.fechaEstudio = fechaEstudio;
        this.fechaSiguiente = fechaEstudio.plusDays(1);
        this.intervaloDias = 1;
    }

    public Tema(Curso curso, String nombre, String notas, LocalDate fechaEstudio) {
        this(curso, nombre, notas, fechaEstudio.atTime(12, 0));
    }

    public void actualizarRepaso(LocalDateTime fechaRepaso, int nuevoIntervalo) {
        this.intervaloDias = nuevoIntervalo;
        this.fechaSiguiente = fechaRepaso.plusDays(nuevoIntervalo);
        this.cantidadRepasos++;
    }

    public Long getId() {
        return id;
    }

    public Curso getCurso() {
        return curso;
    }

    public String getNombre() {
        return nombre;
    }

    public String getNotas() {
        return notas;
    }

    public LocalDateTime getFechaEstudio() {
        return fechaEstudio;
    }

    public LocalDateTime getFechaSiguiente() {
        return fechaSiguiente;
    }

    public int getIntervaloDias() {
        return intervaloDias;
    }

    public int getCantidadRepasos() {
        return cantidadRepasos;
    }

    public void actualizarEstadisticasRepasos(int cantidad, int intervalo, LocalDateTime siguiente) {
        this.cantidadRepasos = cantidad;
        this.intervaloDias = Math.max(1, intervalo);
        this.fechaSiguiente = siguiente;
    }

    public void actualizarDatos(String nombre, String notas, LocalDateTime fechaEstudio) {
        this.nombre = nombre;
        this.notas = notas;
        this.fechaEstudio = fechaEstudio;
    }

    public void setFechaSiguiente(LocalDateTime fechaSiguiente) {
        this.fechaSiguiente = fechaSiguiente;
    }

}
