package com.avance1DWI.backend.service;

import com.avance1DWI.backend.dto.ActividadEstadoRequest;
import com.avance1DWI.backend.dto.ActividadRequest;
import com.avance1DWI.backend.dto.MoverActividadRequest;
import com.avance1DWI.backend.dto.HorarioActividadRequest;
import com.avance1DWI.backend.dto.OrganizarHorariosRequest;
import com.avance1DWI.backend.dto.OrdenActividadesRequest;
import com.avance1DWI.backend.dto.SerieActividadRequest;
import com.avance1DWI.backend.entity.Actividad;
import com.avance1DWI.backend.entity.FrecuenciaActividad;
import com.avance1DWI.backend.entity.PrioridadActividad;
import com.avance1DWI.backend.entity.SerieActividad;
import com.avance1DWI.backend.repository.ActividadRepository;
import com.avance1DWI.backend.repository.SerieActividadRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.DayOfWeek;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ActividadServiceTest {

    @Mock
    private ActividadRepository actividadRepository;
    @Mock
    private SerieActividadRepository serieRepository;

    private ActividadService service;

    @BeforeEach
    void prepararServicio() {
        service = new ActividadService(actividadRepository, serieRepository);
    }

    @Test
    void creaActividadConHorarioYPrioridadEnLaFechaElegida() {
        LocalDate fecha = LocalDate.now().plusDays(1);
        when(actividadRepository.findAllByFechaProgramadaOrderByOrdenAscIdAsc(fecha))
                .thenReturn(List.of(actividad("Primera", fecha, 0)));
        when(actividadRepository.save(any(Actividad.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        var actividad = service.crear(new ActividadRequest(
                "Leer capítulo 2", "Páginas 10 a 20", fecha, LocalTime.of(9, 0), 45, PrioridadActividad.ALTA
        ));

        assertEquals("Leer capítulo 2", actividad.nombre());
        assertEquals(fecha, actividad.fechaProgramada());
        assertEquals(1, actividad.orden());
        assertEquals(LocalTime.of(9, 30), actividad.horaInicio());
        assertEquals(45, actividad.duracionMinutos());
        assertEquals(PrioridadActividad.ALTA, actividad.prioridad());
        assertFalse(actividad.completada());
    }

    @Test
    void rechazaUnHorarioQuePasaDeLaMedianoche() {
        var solicitud = new ActividadRequest(
                "Estudiar", null, LocalDate.now(), LocalTime.of(23, 30), 60, PrioridadActividad.MEDIA
        );
        ResponseStatusException error = assertThrows(ResponseStatusException.class, () -> service.crear(solicitud));
        assertEquals(400, error.getStatusCode().value());
        verify(actividadRepository, never()).save(any(Actividad.class));
    }

    @Test
    void listaSoloLoProgramadoParaElDiaConsultado() {
        LocalDate fecha = LocalDate.now();
        when(actividadRepository.findAllByFechaProgramadaOrderByOrdenAscIdAsc(fecha))
                .thenReturn(List.of(actividad("Resolver ejercicios", fecha, 0)));

        var actividades = service.listar(fecha);

        assertEquals(1, actividades.size());
        assertEquals("Resolver ejercicios", actividades.get(0).nombre());
    }

    @Test
    void permiteCompletarYReabrirUnaActividad() {
        Actividad actividad = actividad("Repasar apuntes", LocalDate.now(), 0);
        when(actividadRepository.findById(1L)).thenReturn(Optional.of(actividad));
        when(actividadRepository.save(any(Actividad.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        assertTrue(service.actualizarEstado(1L, new ActividadEstadoRequest(true)).completada());
        assertFalse(service.actualizarEstado(1L, new ActividadEstadoRequest(false)).completada());
        verify(actividadRepository, times(2)).save(actividad);
    }

    @Test
    void persisteElOrdenNuevoSoloParaLasActividadesDeLaFecha() {
        LocalDate fecha = LocalDate.now();
        Actividad primera = actividad("Primera", fecha, 0);
        Actividad segunda = actividad("Segunda", fecha, 1);
        segunda.setCompletada(true);
        setId(primera, 11L);
        setId(segunda, 12L);
        when(actividadRepository.findAllByFechaProgramadaOrderByOrdenAscIdAsc(fecha))
                .thenReturn(List.of(primera, segunda));
        when(actividadRepository.saveAll(anyList())).thenAnswer(invocacion -> invocacion.getArgument(0));

        var respuesta = service.reordenar(new OrdenActividadesRequest(fecha, List.of(12L, 11L)));

        assertEquals(0, segunda.getOrden());
        assertEquals(1, primera.getOrden());
        assertEquals(List.of(12L, 11L), respuesta.stream().map(item -> item.id()).toList());
        assertTrue(respuesta.stream().allMatch(item -> item.fechaProgramada().equals(fecha)));
        assertTrue(respuesta.get(0).completada());
        assertFalse(respuesta.get(1).completada());
        verify(actividadRepository).saveAll(anyList());
    }

    @Test
    void rechazaIdDeOtraFechaOListaIncompletaSinGuardar() {
        LocalDate fecha = LocalDate.now();
        Actividad actividad = actividad("Tarea", fecha, 0);
        setId(actividad, 11L);
        when(actividadRepository.findAllByFechaProgramadaOrderByOrdenAscIdAsc(fecha))
                .thenReturn(List.of(actividad));

        ResponseStatusException error = assertThrows(ResponseStatusException.class, () ->
                service.reordenar(new OrdenActividadesRequest(fecha, List.of(99L))));
        assertEquals(400, error.getStatusCode().value());
        verify(actividadRepository, never()).saveAll(anyList());
    }

    @Test
    void organizaLosHorariosPendientesSinMoverLasActividadesHechas() {
        LocalDate fecha = LocalDate.now();
        Actividad primera = actividad("Limpiar", fecha, 0);
        Actividad segunda = actividad("Bañarse", fecha, 1);
        Actividad completada = actividad("Desayunar", fecha, 2);
        completada.setCompletada(true);
        setId(primera, 11L);
        setId(segunda, 12L);
        setId(completada, 13L);
        when(actividadRepository.findAllByFechaProgramadaOrderByOrdenAscIdAsc(fecha))
                .thenReturn(List.of(primera, segunda, completada));
        when(actividadRepository.saveAll(anyList())).thenAnswer(invocacion -> invocacion.getArgument(0));

        var respuesta = service.organizarHorarios(new OrganizarHorariosRequest(fecha, List.of(
                new HorarioActividadRequest(11L, LocalTime.of(9, 0)),
                new HorarioActividadRequest(12L, LocalTime.of(10, 0))
        )));

        assertEquals(LocalTime.of(9, 0), respuesta.get(0).horaInicio());
        assertEquals(LocalTime.of(10, 0), respuesta.get(1).horaInicio());
        assertEquals(LocalTime.of(9, 0), completada.getHoraInicio());
        verify(actividadRepository).saveAll(List.of(primera, segunda));
    }

    @Test
    void rechazaUnPlanDeHorariosQueTodaviaSeCruza() {
        LocalDate fecha = LocalDate.now();
        Actividad primera = actividad("Primera", fecha, 0);
        Actividad segunda = actividad("Segunda", fecha, 1);
        setId(primera, 11L);
        setId(segunda, 12L);
        when(actividadRepository.findAllByFechaProgramadaOrderByOrdenAscIdAsc(fecha))
                .thenReturn(List.of(primera, segunda));

        ResponseStatusException error = assertThrows(ResponseStatusException.class, () ->
                service.organizarHorarios(new OrganizarHorariosRequest(fecha, List.of(
                        new HorarioActividadRequest(11L, LocalTime.of(9, 0)),
                        new HorarioActividadRequest(12L, LocalTime.of(9, 15))
                ))));

        assertEquals(409, error.getStatusCode().value());
        verify(actividadRepository, never()).saveAll(anyList());
    }

    @Test
    void creaOcurrenciasDiariasEnElRangoElegido() {
        LocalDate inicio = LocalDate.now().plusDays(1);
        LocalDate fin = inicio.plusDays(2);
        when(serieRepository.save(any(SerieActividad.class))).thenAnswer(invocacion -> {
            SerieActividad serie = invocacion.getArgument(0);
            setId(serie, 7L);
            return serie;
        });
        when(actividadRepository.findAllByFechaProgramadaBetweenOrderByFechaProgramadaAscOrdenAscIdAsc(inicio, fin))
                .thenReturn(List.of());
        when(actividadRepository.findAllBySerieIdAndFechaOcurrenciaBetween(7L, inicio, fin)).thenReturn(List.of());

        var response = service.crearSerie(new SerieActividadRequest(
                "Lectura", null, LocalTime.of(9, 0), 30, PrioridadActividad.MEDIA,
                inicio, fin, FrecuenciaActividad.DIARIA, List.of()
        ));

        assertEquals(7L, response.id());
        verify(actividadRepository).saveAll(argThat(actividades -> {
            List<Actividad> generadas = (List<Actividad>) actividades;
            return generadas.size() == 3
                    && generadas.stream().allMatch(item -> item.getSerieId().equals(7L))
                    && generadas.stream().map(Actividad::getFechaProgramada).distinct().count() == 3;
        }));
    }

    @Test
    void eligeUnaHoraLibreComunParaUnaRepeticion() {
        LocalDate inicio = LocalDate.now().plusDays(1);
        LocalDate fin = inicio.plusDays(1);
        when(serieRepository.save(any(SerieActividad.class))).thenAnswer(invocacion -> {
            SerieActividad serie = invocacion.getArgument(0);
            setId(serie, 17L);
            return serie;
        });
        Actividad primeraFecha = actividad("Primera fecha", inicio, 0, 60);
        Actividad segundaFecha = actividad("Segunda fecha", fin, 0, 60);
        when(actividadRepository.findAllByFechaProgramadaBetweenOrderByFechaProgramadaAscOrdenAscIdAsc(inicio, fin))
                .thenReturn(List.of(primeraFecha, segundaFecha));
        when(actividadRepository.findAllBySerieIdAndFechaOcurrenciaBetween(17L, inicio, fin)).thenReturn(List.of());

        var response = service.crearSerie(new SerieActividadRequest(
                "Lectura", null, LocalTime.of(9, 0), 60, PrioridadActividad.MEDIA,
                inicio, fin, FrecuenciaActividad.DIARIA, List.of()
        ));

        assertEquals(LocalTime.of(10, 0), response.horaInicio());
        verify(actividadRepository).saveAll(argThat(actividades -> {
            List<Actividad> generadas = (List<Actividad>) actividades;
            return generadas.size() == 2
                    && generadas.stream().allMatch(item -> item.getHoraInicio().equals(LocalTime.of(10, 0)));
        }));
    }

    @Test
    void creaSoloLosDiasElegidosEnUnaRepeticionSemanal() {
        LocalDate inicio = LocalDate.now().with(DayOfWeek.MONDAY).plusWeeks(1);
        LocalDate fin = inicio.plusDays(6);
        when(serieRepository.save(any(SerieActividad.class))).thenAnswer(invocacion -> {
            SerieActividad serie = invocacion.getArgument(0);
            setId(serie, 9L);
            return serie;
        });
        when(actividadRepository.findAllByFechaProgramadaBetweenOrderByFechaProgramadaAscOrdenAscIdAsc(inicio, fin))
                .thenReturn(List.of());
        when(actividadRepository.findAllBySerieIdAndFechaOcurrenciaBetween(9L, inicio, fin)).thenReturn(List.of());

        service.crearSerie(new SerieActividadRequest(
                "Práctica", null, LocalTime.of(10, 0), 40, PrioridadActividad.MEDIA,
                inicio, fin, FrecuenciaActividad.SEMANAL, List.of(1, 3)
        ));

        verify(actividadRepository).saveAll(argThat(actividades -> {
            List<Actividad> generadas = (List<Actividad>) actividades;
            return generadas.size() == 2
                    && generadas.stream().allMatch(item -> List.of(1, 3).contains(item.getFechaProgramada().getDayOfWeek().getValue()));
        }));
    }

    @Test
    void noDuplicaUnaOcurrenciaQueYaExisteAlActualizarLaSerie() {
        LocalDate inicio = LocalDate.now().plusDays(1);
        LocalDate fin = inicio.plusDays(2);
        SerieActividad serie = serie(inicio, fin);
        setId(serie, 8L);
        Actividad existente = actividad("Lectura", inicio, 0);
        existente.setSerie(8L, inicio);
        when(serieRepository.findById(8L)).thenReturn(Optional.of(serie));
        when(serieRepository.save(any(SerieActividad.class))).thenAnswer(invocacion -> invocacion.getArgument(0));
        when(actividadRepository.findAllBySerieIdAndFechaProgramadaGreaterThanEqualAndCompletadaFalse(eq(8L), any()))
                .thenReturn(List.of());
        when(actividadRepository.findAllByFechaProgramadaBetweenOrderByFechaProgramadaAscOrdenAscIdAsc(any(), eq(fin)))
                .thenReturn(List.of(existente));
        when(actividadRepository.findAllBySerieIdAndFechaOcurrenciaBetween(eq(8L), any(), eq(fin)))
                .thenReturn(List.of(existente));

        service.actualizarSerie(8L, new SerieActividadRequest(
                "Lectura", null, LocalTime.of(9, 0), 30, PrioridadActividad.MEDIA,
                inicio, fin, FrecuenciaActividad.DIARIA, List.of()
        ));

        verify(actividadRepository).saveAll(argThat(actividades -> !actividades.iterator().hasNext()));
    }

    @Test
    void mueveSoloActividadesPendientesYConservaLaFechaOriginalDeLaRepeticion() {
        LocalDate fecha = LocalDate.now();
        Actividad actividad = actividad("Lectura", fecha, 0);
        actividad.setSerie(4L, fecha);
        LocalDate nuevaFecha = fecha.plusDays(1);
        when(actividadRepository.findById(2L)).thenReturn(Optional.of(actividad));
        when(actividadRepository.findAllByFechaProgramadaOrderByOrdenAscIdAsc(nuevaFecha))
                .thenReturn(List.of(actividad("Otra", nuevaFecha, 0)));
        when(actividadRepository.save(any(Actividad.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        var response = service.mover(2L, new MoverActividadRequest(nuevaFecha));

        assertEquals(nuevaFecha, response.fechaProgramada());
        assertEquals(4L, response.serieId());
        assertEquals(fecha, actividad.getFechaOcurrencia());
        assertEquals(1, response.orden());
    }

    @Test
    void impideMoverUnaActividadCompletada() {
        Actividad actividad = actividad("Ya hecha", LocalDate.now(), 0);
        actividad.setCompletada(true);
        when(actividadRepository.findById(2L)).thenReturn(Optional.of(actividad));

        ResponseStatusException error = assertThrows(ResponseStatusException.class, () ->
                service.mover(2L, new MoverActividadRequest(LocalDate.now().plusDays(1))));

        assertEquals(409, error.getStatusCode().value());
        verify(actividadRepository, never()).save(any(Actividad.class));
    }

    @Test
    void cancelarSerieRetiraPendientesYConservaLasCompletadas() {
        LocalDate hoy = LocalDate.now();
        SerieActividad serie = serie(hoy, hoy.plusDays(4));
        setId(serie, 10L);
        Actividad pendiente = actividad("Pendiente", hoy.plusDays(1), 0);
        pendiente.setSerie(10L, hoy.plusDays(1));
        when(serieRepository.findById(10L)).thenReturn(Optional.of(serie));
        when(serieRepository.save(serie)).thenReturn(serie);
        when(actividadRepository.findAllBySerieIdAndFechaProgramadaGreaterThanEqualAndCompletadaFalse(10L, hoy))
                .thenReturn(List.of(pendiente));

        service.cancelarSerie(10L);

        assertFalse(serie.isActiva());
        verify(actividadRepository).deleteAll(List.of(pendiente));
    }

    private Actividad actividad(String nombre, LocalDate fecha, int orden) {
        return new Actividad(nombre, null, fecha, orden, LocalTime.of(9, 0), 30, PrioridadActividad.MEDIA);
    }

    private Actividad actividad(String nombre, LocalDate fecha, int orden, int duracionMinutos) {
        return new Actividad(
                nombre, null, fecha, orden, LocalTime.of(9, 0), duracionMinutos, PrioridadActividad.MEDIA
        );
    }

    private SerieActividad serie(LocalDate inicio, LocalDate fin) {
        return new SerieActividad(
                "Lectura", null, LocalTime.of(9, 0), 30, PrioridadActividad.MEDIA,
                inicio, fin, FrecuenciaActividad.DIARIA, null
        );
    }

    private void setId(Object entity, Long id) {
        try {
            var campo = entity.getClass().getDeclaredField("id");
            campo.setAccessible(true);
            campo.set(entity, id);
        } catch (ReflectiveOperationException error) {
            throw new AssertionError(error);
        }
    }
}
