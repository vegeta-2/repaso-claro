package com.avance1DWI.backend.service;

import com.avance1DWI.backend.dto.ActividadEstadoRequest;
import com.avance1DWI.backend.dto.ActividadRequest;
import com.avance1DWI.backend.dto.ActividadResponse;
import com.avance1DWI.backend.dto.MoverActividadRequest;
import com.avance1DWI.backend.dto.OrdenActividadesRequest;
import com.avance1DWI.backend.dto.SerieActividadRequest;
import com.avance1DWI.backend.dto.SerieActividadResponse;
import com.avance1DWI.backend.entity.Actividad;
import com.avance1DWI.backend.entity.FrecuenciaActividad;
import com.avance1DWI.backend.entity.SerieActividad;
import com.avance1DWI.backend.repository.ActividadRepository;
import com.avance1DWI.backend.repository.SerieActividadRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.Map;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

@Service
public class ActividadService {

    private final ActividadRepository actividadRepository;
    private final SerieActividadRepository serieRepository;

    public ActividadService(ActividadRepository actividadRepository, SerieActividadRepository serieRepository) {
        this.actividadRepository = actividadRepository;
        this.serieRepository = serieRepository;
    }

    @Transactional(readOnly = true)
    public List<ActividadResponse> listar(LocalDate fecha) {
        return actividadRepository.findAllByFechaProgramadaOrderByOrdenAscIdAsc(fecha)
                .stream().map(this::convertir).toList();
    }

    @Transactional
    public ActividadResponse crear(ActividadRequest request) {
        validarHorario(request.horaInicio(), request.duracionMinutos());
        List<Actividad> delDia = actividadRepository
                .findAllByFechaProgramadaOrderByOrdenAscIdAsc(request.fechaProgramada());
        Actividad actividad = new Actividad(
                request.nombre().trim(),
                limpiar(request.detalle()),
                request.fechaProgramada(),
                siguienteOrden(delDia),
                request.horaInicio(),
                request.duracionMinutos(),
                request.prioridad()
        );
        return convertir(actividadRepository.save(actividad));
    }

    @Transactional
    public SerieActividadResponse crearSerie(SerieActividadRequest request) {
        validarSerie(request);
        SerieActividad serie = serieRepository.save(crearSerie(request, diasSemanaNormalizados(request)));
        generarOcurrencias(serie, LocalDate.now());
        return convertir(serie);
    }

    @Transactional(readOnly = true)
    public SerieActividadResponse obtenerSerie(Long id) {
        return convertir(buscarSerie(id));
    }

    @Transactional
    public SerieActividadResponse actualizarSerie(Long id, SerieActividadRequest request) {
        validarSerie(request);
        SerieActividad serie = buscarSerie(id);
        if (!serie.isActiva()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Esta repetición ya fue cancelada.");
        }
        serie.actualizar(
                request.nombre().trim(),
                limpiar(request.detalle()),
                request.horaInicio(),
                request.duracionMinutos(),
                request.prioridad(),
                request.fechaInicio(),
                request.fechaFin(),
                request.frecuencia(),
                guardarDiasSemana(request)
        );
        serieRepository.save(serie);

        LocalDate hoy = LocalDate.now();
        List<Actividad> pendientes = actividadRepository
                .findAllBySerieIdAndFechaProgramadaGreaterThanEqualAndCompletadaFalse(id, hoy);
        List<Actividad> movidas = pendientes.stream()
                .filter(actividad -> !actividad.getFechaProgramada().equals(actividad.getFechaOcurrencia()))
                .toList();
        List<Actividad> normales = pendientes.stream()
                .filter(actividad -> actividad.getFechaProgramada().equals(actividad.getFechaOcurrencia()))
                .toList();
        actividadRepository.deleteAll(normales);
        movidas.forEach(actividad -> actividad.actualizarDesdeSerie(serie));
        actividadRepository.saveAll(movidas);
        generarOcurrencias(serie, hoy);
        return convertir(serie);
    }

    @Transactional
    public void cancelarSerie(Long id) {
        SerieActividad serie = buscarSerie(id);
        serie.cancelar();
        serieRepository.save(serie);
        actividadRepository.deleteAll(
                actividadRepository.findAllBySerieIdAndFechaProgramadaGreaterThanEqualAndCompletadaFalse(
                        id,
                        LocalDate.now()
                )
        );
    }

    @Transactional
    public ActividadResponse mover(Long id, MoverActividadRequest request) {
        Actividad actividad = actividadRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la actividad."));
        if (actividad.isCompletada()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Solo puedes mover una actividad pendiente.");
        }
        if (!actividad.getFechaProgramada().equals(request.fechaProgramada())) {
            int nuevoOrden = siguienteOrden(actividadRepository
                    .findAllByFechaProgramadaOrderByOrdenAscIdAsc(request.fechaProgramada()));
            actividad.moverA(request.fechaProgramada(), nuevoOrden);
        }
        return convertir(actividadRepository.save(actividad));
    }

    @Transactional
    public List<ActividadResponse> reordenar(OrdenActividadesRequest request) {
        List<Actividad> delDia = actividadRepository
                .findAllByFechaProgramadaOrderByOrdenAscIdAsc(request.fecha());
        Set<Long> idsDelDia = delDia.stream().map(Actividad::getId).collect(Collectors.toSet());
        Set<Long> idsSolicitados = new HashSet<>(request.actividades());
        if (idsSolicitados.size() != request.actividades().size() || !idsSolicitados.equals(idsDelDia)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El orden debe incluir una sola vez todas las actividades de la fecha elegida."
            );
        }

        var porId = delDia.stream().collect(Collectors.toMap(Actividad::getId, actividad -> actividad));
        for (int indice = 0; indice < request.actividades().size(); indice++) {
            porId.get(request.actividades().get(indice)).setOrden(indice);
        }
        actividadRepository.saveAll(delDia);
        return delDia.stream()
                .sorted(Comparator.comparingInt(Actividad::getOrden).thenComparing(Actividad::getId))
                .map(this::convertir)
                .toList();
    }

    @Transactional
    public ActividadResponse actualizarEstado(Long id, ActividadEstadoRequest request) {
        Actividad actividad = actividadRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la actividad."));
        actividad.setCompletada(request.completada());
        return convertir(actividadRepository.save(actividad));
    }

    @Transactional
    public void eliminar(Long id) {
        Actividad actividad = actividadRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la actividad."));
        if (actividad.getSerieId() != null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Esta actividad se repite. Cancela la repetición desde sus opciones."
            );
        }
        actividadRepository.delete(actividad);
    }

    private ActividadResponse convertir(Actividad actividad) {
        return new ActividadResponse(
                actividad.getId(),
                actividad.getNombre(),
                actividad.getDetalle(),
                actividad.getFechaProgramada(),
                actividad.getOrden(),
                actividad.isCompletada(),
                actividad.getHoraInicio(),
                actividad.getDuracionMinutos(),
                actividad.getPrioridad(),
                actividad.getSerieId()
        );
    }

    private SerieActividadResponse convertir(SerieActividad serie) {
        List<Integer> dias = serie.getDiasSemana() == null || serie.getDiasSemana().isBlank()
                ? List.of()
                : java.util.Arrays.stream(serie.getDiasSemana().split(","))
                    .map(Integer::parseInt)
                    .toList();
        return new SerieActividadResponse(
                serie.getId(),
                serie.getNombre(),
                serie.getDetalle(),
                serie.getHoraInicio(),
                serie.getDuracionMinutos(),
                serie.getPrioridad(),
                serie.getFechaInicio(),
                serie.getFechaFin(),
                serie.getFrecuencia(),
                dias,
                serie.isActiva()
        );
    }

    private SerieActividad buscarSerie(Long id) {
        return serieRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró la repetición."));
    }

    private SerieActividad crearSerie(SerieActividadRequest request, String diasSemana) {
        return new SerieActividad(
                request.nombre().trim(),
                limpiar(request.detalle()),
                request.horaInicio(),
                request.duracionMinutos(),
                request.prioridad(),
                request.fechaInicio(),
                request.fechaFin(),
                request.frecuencia(),
                diasSemana
        );
    }

    private void validarSerie(SerieActividadRequest request) {
        validarHorario(request.horaInicio(), request.duracionMinutos());
        if (request.fechaFin().isBefore(request.fechaInicio())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La fecha final debe ser igual o posterior al inicio.");
        }
        if (ChronoUnit.DAYS.between(request.fechaInicio(), request.fechaFin()) > 365) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La repetición puede cubrir como máximo un año.");
        }
        if (request.frecuencia() == FrecuenciaActividad.SEMANAL
                && (request.diasSemana().isEmpty()
                || request.diasSemana().stream().distinct().count() != request.diasSemana().size())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Elige al menos un día de la semana sin repetirlo.");
        }
    }

    private void validarHorario(java.time.LocalTime hora, int duracion) {
        if (duracion < 5 || duracion > 1440 || hora.toSecondOfDay() / 60 + duracion > 1440) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La duración debe ser de 5 minutos como mínimo y terminar antes de la medianoche."
            );
        }
    }

    private String diasSemanaNormalizados(SerieActividadRequest request) {
        if (request.frecuencia() != FrecuenciaActividad.SEMANAL) return null;
        return request.diasSemana().stream().distinct().sorted()
                .map(String::valueOf).collect(Collectors.joining(","));
    }

    private String guardarDiasSemana(SerieActividadRequest request) {
        return diasSemanaNormalizados(request);
    }

    private void generarOcurrencias(SerieActividad serie, LocalDate desde) {
        LocalDate inicio = serie.getFechaInicio().isAfter(desde) ? serie.getFechaInicio() : desde;
        LocalDate fin = serie.getFechaFin();
        if (inicio.isAfter(fin)) return;

        List<Actividad> existentesEnRango = actividadRepository
                .findAllByFechaProgramadaBetweenOrderByFechaProgramadaAscOrdenAscIdAsc(inicio, fin);
        Map<LocalDate, Integer> siguienteOrden = existentesEnRango.stream().collect(Collectors.groupingBy(
                Actividad::getFechaProgramada,
                Collectors.collectingAndThen(
                        Collectors.mapping(Actividad::getOrden, Collectors.maxBy(Integer::compareTo)),
                        maximo -> maximo.map(valor -> valor + 1).orElse(0)
                )
        ));
        Set<LocalDate> yaProgramadas = actividadRepository
                .findAllBySerieIdAndFechaOcurrenciaBetween(serie.getId(), inicio, fin).stream()
                .map(Actividad::getFechaOcurrencia)
                .collect(Collectors.toCollection(TreeSet::new));
        Set<Integer> diasElegidos = serie.getDiasSemana() == null || serie.getDiasSemana().isBlank()
                ? Set.of()
                : java.util.Arrays.stream(serie.getDiasSemana().split(","))
                    .map(Integer::parseInt)
                    .collect(Collectors.toSet());

        List<Actividad> nuevas = new ArrayList<>();
        for (LocalDate fecha = inicio; !fecha.isAfter(fin); fecha = fecha.plusDays(1)) {
            boolean coincide = serie.getFrecuencia() == FrecuenciaActividad.DIARIA
                    || diasElegidos.contains(fecha.getDayOfWeek().getValue());
            if (!coincide || yaProgramadas.contains(fecha)) continue;
            int orden = siguienteOrden.getOrDefault(fecha, 0);
            Actividad actividad = new Actividad(
                    serie.getNombre(),
                    serie.getDetalle(),
                    fecha,
                    orden,
                    serie.getHoraInicio(),
                    serie.getDuracionMinutos(),
                    serie.getPrioridad()
            );
            actividad.setSerie(serie.getId(), fecha);
            nuevas.add(actividad);
            siguienteOrden.put(fecha, orden + 1);
        }
        actividadRepository.saveAll(nuevas);
    }

    private int siguienteOrden(List<Actividad> actividades) {
        return actividades.stream().mapToInt(Actividad::getOrden).max().orElse(-1) + 1;
    }

    private String limpiar(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
