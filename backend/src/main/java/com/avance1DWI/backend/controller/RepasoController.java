package com.avance1DWI.backend.controller;

import com.avance1DWI.backend.dto.*;
import com.avance1DWI.backend.service.RepasoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class RepasoController {

    private final RepasoService repasoService;

    public RepasoController(RepasoService repasoService) {
        this.repasoService = repasoService;
    }

    @GetMapping("/cursos")
    public List<CursoResponse> listarCursos() {
        return repasoService.listarCursos();
    }

    @PostMapping("/cursos")
    @ResponseStatus(HttpStatus.CREATED)
    public CursoResponse crearCurso(@Valid @RequestBody CursoRequest request) {
        return repasoService.crearCurso(request);
    }

    @DeleteMapping("/cursos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarCurso(@PathVariable Long id) {
        repasoService.eliminarCurso(id);
    }

    @PutMapping("/cursos/{id}")
    public CursoResponse actualizarCurso(@PathVariable Long id, @Valid @RequestBody CursoUpdateRequest request) {
        return repasoService.actualizarCurso(id, request);
    }

    @GetMapping("/temas")
    public List<TemaResponse> listarTemas(@RequestParam(required = false) Long cursoId) {
        return repasoService.listarTemas(cursoId);
    }

    @PostMapping("/temas")
    @ResponseStatus(HttpStatus.CREATED)
    public TemaResponse crearTema(@Valid @RequestBody TemaRequest request) {
        return repasoService.crearTema(request);
    }

    @PutMapping("/temas/{id}")
    public TemaResponse actualizarTema(@PathVariable Long id, @Valid @RequestBody TemaUpdateRequest request) {
        return repasoService.actualizarTema(id, request);
    }

    @DeleteMapping("/temas/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarTema(@PathVariable Long id) {
        repasoService.eliminarTema(id);
    }

    @PostMapping("/temas/{id}/repasos")
    public TemaResponse registrarRepaso(
            @PathVariable Long id,
            @Valid @RequestBody RepasoRequest request
    ) {
        return repasoService.registrarRepaso(id, request);
    }

    @GetMapping("/temas/{id}/repasos")
    public List<RepasoResponse> listarRepasos(@PathVariable Long id) {
        return repasoService.listarRepasos(id);
    }

    @PutMapping("/repasos/{id}/fecha")
    public RepasoResponse moverRepaso(
            @PathVariable Long id,
            @Valid @RequestBody MoverRepasoRequest request
    ) {
        return repasoService.moverRepaso(id, request);
    }

    @DeleteMapping("/repasos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancelarRepaso(@PathVariable Long id) {
        repasoService.cancelarRepaso(id);
    }

    @PutMapping("/repasos/{id}/estado")
    public RepasoResponse cambiarEstadoRepaso(
            @PathVariable Long id,
            @Valid @RequestBody RepasoEstadoRequest request
    ) {
        return repasoService.cambiarEstadoRepaso(id, request);
    }

    @PostMapping("/temas/{id}/repasos/regenerar")
    public List<RepasoResponse> regenerarRepasos(
            @PathVariable Long id,
            @RequestParam(defaultValue = "false") boolean reemplazarPendientes
    ) {
        return repasoService.regenerarRepasosTema(id, reemplazarPendientes);
    }

}
