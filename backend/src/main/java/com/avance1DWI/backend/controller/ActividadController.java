package com.avance1DWI.backend.controller;

import com.avance1DWI.backend.dto.ActividadEstadoRequest;
import com.avance1DWI.backend.dto.ActividadRequest;
import com.avance1DWI.backend.dto.ActividadResponse;
import com.avance1DWI.backend.dto.OrdenActividadesRequest;
import com.avance1DWI.backend.dto.MoverActividadRequest;
import com.avance1DWI.backend.dto.OrganizarHorariosRequest;
import com.avance1DWI.backend.dto.SerieActividadRequest;
import com.avance1DWI.backend.dto.SerieActividadResponse;
import com.avance1DWI.backend.service.ActividadService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/actividades")
public class ActividadController {

    private final ActividadService actividadService;

    public ActividadController(ActividadService actividadService) {
        this.actividadService = actividadService;
    }

    @GetMapping
    public List<ActividadResponse> listar(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fecha
    ) {
        return actividadService.listar(fecha);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ActividadResponse crear(@Valid @RequestBody ActividadRequest request) {
        return actividadService.crear(request);
    }

    @PostMapping("/series")
    @ResponseStatus(HttpStatus.CREATED)
    public SerieActividadResponse crearSerie(@Valid @RequestBody SerieActividadRequest request) {
        return actividadService.crearSerie(request);
    }

    @GetMapping("/series/{id}")
    public SerieActividadResponse obtenerSerie(@PathVariable Long id) {
        return actividadService.obtenerSerie(id);
    }

    @PutMapping("/series/{id}")
    public SerieActividadResponse actualizarSerie(
            @PathVariable Long id,
            @Valid @RequestBody SerieActividadRequest request
    ) {
        return actividadService.actualizarSerie(id, request);
    }

    @DeleteMapping("/series/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelarSerie(@PathVariable Long id) {
        actividadService.cancelarSerie(id);
    }

    @PutMapping("/orden")
    public List<ActividadResponse> reordenar(@Valid @RequestBody OrdenActividadesRequest request) {
        return actividadService.reordenar(request);
    }

    @PutMapping("/horarios")
    public List<ActividadResponse> organizarHorarios(@Valid @RequestBody OrganizarHorariosRequest request) {
        return actividadService.organizarHorarios(request);
    }

    @PutMapping("/{id}/estado")
    public ActividadResponse actualizarEstado(
            @PathVariable Long id,
            @Valid @RequestBody ActividadEstadoRequest request
    ) {
        return actividadService.actualizarEstado(id, request);
    }

    @PutMapping("/{id}/fecha")
    public ActividadResponse mover(
            @PathVariable Long id,
            @Valid @RequestBody MoverActividadRequest request
    ) {
        return actividadService.mover(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        actividadService.eliminar(id);
    }
}
