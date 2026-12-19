package com.avance1DWI.backend.service;

import com.avance1DWI.backend.dto.*;
import com.avance1DWI.backend.entity.Curso;
import com.avance1DWI.backend.entity.Repaso;
import com.avance1DWI.backend.entity.Tema;
import com.avance1DWI.backend.repasos.IntervaloRepaso;
import com.avance1DWI.backend.repository.CursoRepository;
import com.avance1DWI.backend.repository.RepasoRepository;
import com.avance1DWI.backend.repository.TemaRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class RepasoService {

    private final CursoRepository cursoRepository;
    private final TemaRepository temaRepository;
    private final RepasoRepository repasoRepository;

    public RepasoService(
            CursoRepository cursoRepository,
            TemaRepository temaRepository,
            RepasoRepository repasoRepository
    ) {
        this.cursoRepository = cursoRepository;
        this.temaRepository = temaRepository;
        this.repasoRepository = repasoRepository;
    }

    @Transactional(readOnly = true)
    public List<CursoResponse> listarCursos() {
        return cursoRepository.findAllByOrderByNombreAsc().stream()
                .map(curso -> new CursoResponse(curso.getId(), curso.getNombre(), curso.getDescripcion()))
                .toList();
    }

    @Transactional
    public CursoResponse actualizarCurso(Long id, CursoUpdateRequest request) {
        Curso curso = cursoRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el curso."));
        String nombre = request.nombre().trim();
        if (!curso.getNombre().equalsIgnoreCase(nombre)
                && cursoRepository.existsByNombreIgnoreCase(nombre)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un curso con ese nombre.");
        }
        curso.actualizarDatos(nombre, limpiar(request.descripcion()));
        curso = cursoRepository.save(curso);
        return new CursoResponse(curso.getId(), curso.getNombre(), curso.getDescripcion());
    }

    @Transactional
    public CursoResponse crearCurso(CursoRequest request) {
        if (cursoRepository.existsByNombreIgnoreCase(request.nombre().trim())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya existe un curso con ese nombre.");
        }
        Curso curso = cursoRepository.save(new Curso(request.nombre().trim(), limpiar(request.descripcion())));
        return new CursoResponse(curso.getId(), curso.getNombre(), curso.getDescripcion());
    }

    @Transactional
    public void eliminarCurso(Long id) {
        if (!cursoRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el curso.");
        }
        cursoRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public List<TemaResponse> listarTemas(Long cursoId) {
        List<Tema> temas = cursoId == null
                ? temaRepository.findAllByOrderByFechaSiguienteAsc()
                : temaRepository.findAllByCurso_IdOrderByFechaSiguienteAsc(cursoId);
        return temas.stream().map(this::convertirTema).toList();
    }

    @Transactional
    public TemaResponse crearTema(TemaRequest request) {
        Curso curso = cursoRepository.findById(request.cursoId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el curso."));
        Tema tema = new Tema(
                curso,
                request.nombre().trim(),
                limpiar(request.notas()),
                request.fechaEstudio()
        );
        Tema guardado = temaRepository.save(tema);
        generarProgramacionInicial(guardado);
        return convertirTema(guardado);
    }

    @Transactional
    public TemaResponse actualizarTema(Long id, TemaUpdateRequest request) {
        Tema tema = buscarTemaConBloqueo(id);
        tema.actualizarDatos(request.nombre().trim(), limpiar(request.notas()), request.fechaEstudio());
        tema = temaRepository.save(tema);
        repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(id).stream()
                .filter(repaso -> !repaso.isCompletada() && !repaso.isCancelada())
                .toList()
                .forEach(repasoRepository::delete);
        repasoRepository.flush();
        List<Repaso> historial = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(id);
        LocalDateTime base = ultimoRepasoReal(historial).orElse(tema.getFechaEstudio());
        if (historial.stream().noneMatch(Repaso::isCompletada)) {
            generarProgramacionInicial(tema);
        } else {
            generarProgramacionDesde(tema, base, tema.getIntervaloDias());
        }
        return convertirTema(tema);
    }

    @Transactional
    public void eliminarTema(Long id) {
        if (!temaRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el tema.");
        }
        temaRepository.deleteById(id);
    }

    @Transactional
    public TemaResponse registrarRepaso(Long temaId, RepasoRequest request) {
        Tema tema = buscarTemaConBloqueo(temaId);
        Repaso repaso;
        if (request.repasoId() != null) {
            repaso = repasoRepository.findById(request.repasoId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el repaso."));
            if (repaso.getTema().getId() != null && !repaso.getTema().getId().equals(temaId)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El repaso no pertenece a este tema.");
            }
        } else {
            repaso = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(temaId).stream()
                    .filter(item -> !item.isCompletada() && !item.isCancelada())
                    .findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "No hay un repaso pendiente."));
        }
        if (repaso.isCompletada() || repaso.isCancelada()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Este repaso ya no está pendiente.");
        }
        int nuevoIntervalo = IntervaloRepaso.calcular(tema.getIntervaloDias(), request.respuesta());
        LocalDateTime ahora = LocalDateTime.now();
        List<Repaso> pendientes = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(temaId).stream()
                .filter(item -> !item.isCompletada() && !item.isCancelada())
                .sorted((a, b) -> a.getFechaProgramada().compareTo(b.getFechaProgramada()))
                .toList();
        Repaso siguientePendiente = pendientes.stream()
                .filter(item -> !esMismoRepaso(item, repaso))
                .findFirst()
                .orElse(null);
        LocalDateTime fechaSiguienteAnterior = siguientePendiente == null
                ? null
                : siguientePendiente.getFechaProgramada();
        repaso.completar(request.respuesta(), ahora, nuevoIntervalo, fechaSiguienteAnterior);
        repasoRepository.save(repaso);
        tema.actualizarRepaso(ahora, nuevoIntervalo);
        if (siguientePendiente == null) {
            LocalDateTime siguiente = ahora.plusDays(nuevoIntervalo);
            repasoRepository.save(new Repaso(tema, siguiente, nuevoIntervalo));
            tema.setFechaSiguiente(siguiente);
        } else {
            siguientePendiente.mover(ahora.plusDays(nuevoIntervalo));
            repasoRepository.save(siguientePendiente);
            tema.setFechaSiguiente(pendientes.stream()
                    .filter(item -> !esMismoRepaso(item, repaso))
                    .map(Repaso::getFechaProgramada)
                    .min(LocalDateTime::compareTo)
                    .orElseThrow());
        }
        temaRepository.save(tema);
        return convertirTema(tema);
    }

    private boolean esMismoRepaso(Repaso primero, Repaso segundo) {
        return primero == segundo || (primero.getId() != null && primero.getId().equals(segundo.getId()));
    }

    @Transactional
    public RepasoResponse cambiarEstadoRepaso(Long repasoId, RepasoEstadoRequest request) {
        Repaso inicial = repasoRepository.findById(repasoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el repaso."));
        Tema tema = buscarTemaConBloqueo(inicial.getTema().getId());
        Repaso repaso = repasoRepository.findById(repasoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el repaso."));
        if (repaso.isCancelada()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Esta fecha está cancelada. Regenera el plan para volver a usarla.");
        }
        if (Boolean.TRUE.equals(request.completada()) && !repaso.isCompletada()) {
            repaso.marcarHecho(request.respuesta(), LocalDateTime.now());
        } else if (!Boolean.TRUE.equals(request.completada()) && repaso.isCompletada()) {
            repaso.reabrir();
        }
        repasoRepository.save(repaso);
        List<Repaso> todos = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(tema.getId());
        int cantidad = (int) todos.stream().filter(Repaso::isCompletada).count();
        LocalDateTime proximo = todos.stream()
                .filter(item -> !item.isCompletada() && !item.isCancelada())
                .map(Repaso::getFechaProgramada)
                .min(LocalDateTime::compareTo)
                .orElse(null);
        tema.actualizarEstadisticasRepasos(cantidad, tema.getIntervaloDias(), proximo);
        temaRepository.save(tema);
        return convertirRepaso(repaso);
    }

    @Transactional
    public List<RepasoResponse> listarRepasos(Long temaId) {
        Tema tema = temaRepository.findById(temaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el tema."));
        List<Repaso> repasos = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(temaId);
        if (repasos.isEmpty()) {
            tema = buscarTemaConBloqueo(temaId);
            repasos = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(temaId);
            if (repasos.isEmpty()) {
                generarProgramacionInicial(tema);
                temaRepository.save(tema);
                repasos = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(temaId);
            }
        }
        return repasos.stream()
                .map(repaso -> new RepasoResponse(
                        repaso.getId(),
                        repaso.getFechaProgramada(),
                        repaso.getFechaReal(),
                        repaso.getRespuesta(),
                        repaso.getIntervaloDias(),
                        repaso.isCompletada(),
                        repaso.isCancelada()
                ))
                .toList();
    }

    @Transactional
    public RepasoResponse moverRepaso(Long repasoId, MoverRepasoRequest request) {
        Repaso repaso = repasoRepository.findById(repasoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el repaso."));
        repaso.mover(request.fechaProgramada());
        repaso = repasoRepository.save(repaso);
        Tema tema = repaso.getTema();
        actualizarFechaSiguiente(tema);
        temaRepository.save(tema);
        return convertirRepaso(repaso);
    }

    @Transactional
    public RepasoResponse cancelarRepaso(Long repasoId) {
        Repaso repaso = repasoRepository.findById(repasoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el repaso."));
        repaso.cancelar();
        repaso = repasoRepository.save(repaso);
        actualizarFechaSiguiente(repaso.getTema());
        temaRepository.save(repaso.getTema());
        return convertirRepaso(repaso);
    }

    @Transactional
    public List<TemaResponse> regenerarTemasRepasos() {
        for (Tema tema : temaRepository.findAll()) {
            List<Repaso> existentes = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(tema.getId());
            boolean tienePendientes = existentes.stream()
                    .anyMatch(item -> !item.isCompletada() && !item.isCancelada());
            boolean tieneCancelados = existentes.stream().anyMatch(Repaso::isCancelada);
            if (!tienePendientes && !tieneCancelados) {
                var ultimo = ultimoRepasoReal(existentes);
                if (ultimo.isPresent()) {
                    generarProgramacionDesde(tema, ultimo.get(), tema.getIntervaloDias());
                } else {
                    generarProgramacionInicial(tema);
                }
            }
        }
        return listarTemas(null);
    }

    @Transactional
    public List<RepasoResponse> regenerarRepasosTema(Long temaId, boolean reemplazarPendientes) {
        Tema tema = buscarTemaConBloqueo(temaId);
        List<Repaso> existentes = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(temaId);
        boolean hayPendientes = existentes.stream()
                .anyMatch(item -> !item.isCompletada() && !item.isCancelada());
        if (hayPendientes && !reemplazarPendientes) {
            return existentes.stream().map(this::convertirRepaso).toList();
        }
        if (reemplazarPendientes) {
            existentes.stream()
                    .filter(item -> !item.isCompletada() && !item.isCancelada())
                    .toList()
                    .forEach(repasoRepository::delete);
            repasoRepository.flush();
            existentes = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(temaId);
        }
        var ultimo = ultimoRepasoReal(existentes);
        if (ultimo.isPresent()) {
            generarProgramacionDesde(tema, ultimo.get(), tema.getIntervaloDias());
        } else {
            generarProgramacionInicial(tema);
        }
        actualizarFechaSiguiente(tema);
        temaRepository.save(tema);
        return listarRepasos(temaId);
    }

    private TemaResponse convertirTema(Tema tema) {
        var ultimo = repasoRepository.findFirstByTema_IdOrderByFechaRepasoDesc(tema.getId());
        return new TemaResponse(
                tema.getId(),
                tema.getCurso().getId(),
                tema.getCurso().getNombre(),
                tema.getNombre(),
                tema.getNotas(),
                tema.getFechaEstudio(),
                tema.getFechaSiguiente(),
                tema.getIntervaloDias(),
                tema.getCantidadRepasos(),
                ultimo.map(Repaso::getFechaRepaso).orElse(null),
                ultimo.map(Repaso::getRespuesta).orElse(null)
        );
    }

    private Tema buscarTemaConBloqueo(Long temaId) {
        return temaRepository.findByIdForUpdate(temaId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el tema."));
    }

    private RepasoResponse convertirRepaso(Repaso repaso) {
        return new RepasoResponse(
                repaso.getId(),
                repaso.getFechaProgramada(),
                repaso.getFechaReal(),
                repaso.getRespuesta(),
                repaso.getIntervaloDias(),
                repaso.isCompletada(),
                repaso.isCancelada()
        );
    }

    private void generarProgramacionInicial(Tema tema) {
        int[] dias = {1, 3, 7, 14, 30, 60, 90};
        LocalDateTime inicio = tema.getFechaEstudio();
        for (int i = 0; i < dias.length; i++) {
            guardarSiNoExiste(tema, inicio.plusDays(dias[i]), dias[i]);
        }
        if (repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(tema.getId()).isEmpty()) {
            tema.setFechaSiguiente(inicio.plusDays(dias[0]));
        } else {
            actualizarFechaSiguiente(tema);
        }
        temaRepository.save(tema);
    }

    private void generarProgramacionDesde(Tema tema, LocalDateTime base, int intervaloActual) {
        int[] dias = {1, 3, 7, 14, 30, 60, 90};
        int posicion = 0;
        for (int i = 0; i < dias.length; i++) {
            if (dias[i] <= intervaloActual) posicion = i;
        }
        for (int i = posicion; i < dias.length; i++) {
            int intervalo = dias[i];
            guardarSiNoExiste(tema, base.plusDays(intervalo), intervalo);
        }
        actualizarFechaSiguiente(tema);
    }

    private void actualizarFechaSiguiente(Tema tema) {
        List<Repaso> repasos = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(tema.getId());
        repasos.stream()
                .filter(item -> !item.isCompletada() && !item.isCancelada())
                .findFirst()
                .ifPresentOrElse(
                        item -> tema.setFechaSiguiente(item.getFechaProgramada()),
                        () -> tema.setFechaSiguiente(null)
                );
    }

    private void guardarSiNoExiste(Tema tema, LocalDateTime fecha, int intervalo) {
        boolean existe = repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(tema.getId()).stream()
                .anyMatch(repaso -> repaso.getFechaProgramada().equals(fecha));
        if (!existe) {
            repasoRepository.save(new Repaso(tema, fecha, intervalo));
        }
    }

    private java.util.Optional<LocalDateTime> ultimoRepasoReal(List<Repaso> repasos) {
        return repasos.stream()
                .filter(Repaso::isCompletada)
                .map(Repaso::getFechaReal)
                .filter(fecha -> fecha != null)
                .max(LocalDateTime::compareTo);
    }

    private String limpiar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
