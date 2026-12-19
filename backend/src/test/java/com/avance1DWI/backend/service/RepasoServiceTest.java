package com.avance1DWI.backend.service;

import com.avance1DWI.backend.dto.RepasoRequest;
import com.avance1DWI.backend.dto.RepasoEstadoRequest;
import com.avance1DWI.backend.dto.TemaRequest;
import com.avance1DWI.backend.dto.TemaUpdateRequest;
import com.avance1DWI.backend.entity.Curso;
import com.avance1DWI.backend.entity.Repaso;
import com.avance1DWI.backend.entity.Tema;
import com.avance1DWI.backend.repasos.RespuestaRecuerdo;
import com.avance1DWI.backend.repository.CursoRepository;
import com.avance1DWI.backend.repository.RepasoRepository;
import com.avance1DWI.backend.repository.TemaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.List;
import java.util.ArrayList;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RepasoServiceTest {

    @Mock
    private CursoRepository cursoRepository;
    @Mock
    private TemaRepository temaRepository;
    @Mock
    private RepasoRepository repasoRepository;

    private RepasoService service;

    @BeforeEach
    void prepararServicio() {
        service = new RepasoService(cursoRepository, temaRepository, repasoRepository);
    }

    @Test
    void alGuardarUnTemaProgramaElPrimerRepasoParaElDiaSiguiente() {
        Curso curso = new Curso("Biología", null);
        LocalDateTime fechaEstudio = LocalDateTime.of(2026, 12, 1, 9, 30);
        when(cursoRepository.findById(1L)).thenReturn(Optional.of(curso));
        when(temaRepository.save(any(Tema.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        var tema = service.crearTema(new TemaRequest(1L, "Fotosíntesis", null, fechaEstudio));

        assertEquals(fechaEstudio.plusDays(1), tema.fechaSiguiente());
        assertEquals(1, tema.intervaloDias());
        verify(temaRepository, atLeastOnce()).save(any(Tema.class));
    }

    @Test
    void guardarUnaRespuestaActualizaLaFechaYDejaRegistroDelRepaso() {
        Curso curso = new Curso("Biología", null);
        Tema tema = new Tema(curso, "Fotosíntesis", null, LocalDateTime.of(2026, 12, 1, 9, 30));
        Repaso repaso = new Repaso(tema, tema.getFechaEstudio().plusDays(1), 1);
        when(temaRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(tema));
        when(repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(1L)).thenReturn(java.util.List.of(repaso));
        when(repasoRepository.findById(10L)).thenReturn(Optional.of(repaso));
        when(temaRepository.save(any(Tema.class))).thenAnswer(invocacion -> invocacion.getArgument(0));
        when(repasoRepository.save(any(Repaso.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        var respuesta = service.registrarRepaso(1L, new RepasoRequest(RespuestaRecuerdo.BIEN, 10L));

        assertEquals(LocalDate.now().plusDays(3), respuesta.fechaSiguiente().toLocalDate());
        assertEquals(3, respuesta.intervaloDias());
        assertEquals(1, respuesta.cantidadRepasos());
        ArgumentCaptor<Repaso> repasoGuardado = ArgumentCaptor.forClass(Repaso.class);
        verify(repasoRepository, atLeastOnce()).save(repasoGuardado.capture());
        assertEquals(RespuestaRecuerdo.BIEN,
                repasoGuardado.getAllValues().stream()
                        .filter(item -> item.getRespuesta() != null)
                        .findFirst()
                        .orElseThrow()
                        .getRespuesta());
        verify(temaRepository).save(tema);
    }

    @Test
    void alCrearUnTemaProgramaFechasDesdeLaHoraExacta() {
        Curso curso = new Curso("Matemáticas", null);
        LocalDateTime inicio = LocalDateTime.of(2026, 12, 17, 18, 45);
        when(cursoRepository.findById(1L)).thenReturn(Optional.of(curso));
        when(temaRepository.save(any(Tema.class))).thenAnswer(invocacion -> invocacion.getArgument(0));
        when(repasoRepository.save(any(Repaso.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        service.crearTema(new TemaRequest(1L, "Derivadas", null, inicio));

        ArgumentCaptor<Repaso> captor = ArgumentCaptor.forClass(Repaso.class);
        verify(repasoRepository, times(7)).save(captor.capture());
        int[] intervalos = {1, 3, 7, 14, 30, 60, 90};
        for (int i = 0; i < intervalos.length; i++) {
            assertEquals(inicio.plusDays(intervalos[i]), captor.getAllValues().get(i).getFechaProgramada());
        }
    }

    @Test
    void alRecargarNoDuplicaLasFechasProgramadas() {
        LocalDateTime inicio = LocalDateTime.of(2026, 12, 17, 8, 15);
        Tema tema = new Tema(new Curso("Química", null), "Enlaces", null, inicio);
        List<Repaso> guardados = new ArrayList<>();
        when(temaRepository.findById(2L)).thenReturn(Optional.of(tema));
        when(temaRepository.findByIdForUpdate(2L)).thenReturn(Optional.of(tema));
        when(temaRepository.save(any(Tema.class))).thenAnswer(invocacion -> invocacion.getArgument(0));
        when(repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(2L)).thenAnswer(invocacion -> guardados);
        when(repasoRepository.save(any(Repaso.class))).thenAnswer(invocacion -> {
            Repaso repaso = invocacion.getArgument(0);
            guardados.add(repaso);
            return repaso;
        });

        var primeraCarga = service.listarRepasos(2L);
        var segundaCarga = service.listarRepasos(2L);

        assertEquals(7, primeraCarga.size());
        assertEquals(7, segundaCarga.size());
        assertEquals(7, guardados.size());
        assertEquals(inicio.plusDays(1), primeraCarga.get(0).fechaProgramada());
    }

    @Test
    void marcarHechoConservaElHistorialYModificaSoloElSiguienteRepaso() {
        LocalDateTime inicio = LocalDateTime.now().minusDays(1);
        Curso curso = new Curso("Biología", null);
        Tema tema = new Tema(curso, "Célula", null, inicio);
        Repaso hecho = new Repaso(tema, inicio.plusDays(1), 1);
        Repaso siguiente = new Repaso(tema, inicio.plusDays(3), 3);
        Repaso posterior = new Repaso(tema, inicio.plusDays(7), 7);
        when(temaRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(tema));
        when(repasoRepository.findById(10L)).thenReturn(Optional.of(hecho));
        when(repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(1L))
                .thenReturn(List.of(hecho, siguiente, posterior));
        when(repasoRepository.save(any(Repaso.class))).thenAnswer(invocacion -> invocacion.getArgument(0));
        when(temaRepository.save(any(Tema.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        var actualizado = service.registrarRepaso(1L, new RepasoRequest(RespuestaRecuerdo.BIEN, 10L));

        assertEquals(true, hecho.isCompletada());
        assertEquals(RespuestaRecuerdo.BIEN, hecho.getRespuesta());
        assertEquals(LocalDateTime.now().plusDays(3).toLocalDate(), siguiente.getFechaProgramada().toLocalDate());
        assertEquals(inicio.plusDays(7), posterior.getFechaProgramada());
        assertEquals(siguiente.getFechaProgramada(), actualizado.fechaSiguiente());
        verify(repasoRepository, never()).delete(any(Repaso.class));
    }

    @Test
    void checkboxMarcaYDesmarcaSinValorarNiMoverOtrasFechas() {
        LocalDateTime inicio = LocalDateTime.of(2026, 12, 18, 9, 0);
        Tema tema = new Tema(new Curso("Química", null), "Enlaces", null, inicio);
        ReflectionTestUtils.setField(tema, "id", 1L);
        Repaso actual = new Repaso(tema, inicio.plusDays(1), 1);
        Repaso siguiente = new Repaso(tema, inicio.plusDays(3), 3);
        when(repasoRepository.findById(10L)).thenReturn(Optional.of(actual));
        when(temaRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(tema));
        when(repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(1L))
                .thenReturn(List.of(actual, siguiente));
        when(repasoRepository.save(any(Repaso.class))).thenAnswer(invocacion -> invocacion.getArgument(0));
        when(temaRepository.save(any(Tema.class))).thenAnswer(invocacion -> invocacion.getArgument(0));

        var hecho = service.cambiarEstadoRepaso(10L, new RepasoEstadoRequest(true, null));

        assertEquals(true, hecho.completada());
        assertEquals(null, hecho.respuesta());
        assertEquals(inicio.plusDays(1), actual.getFechaProgramada());
        assertEquals(inicio.plusDays(3), siguiente.getFechaProgramada());
        assertEquals(inicio.plusDays(3), tema.getFechaSiguiente());

        var pendiente = service.cambiarEstadoRepaso(10L, new RepasoEstadoRequest(false, null));

        assertEquals(false, pendiente.completada());
        assertEquals(null, actual.getFechaReal());
        assertEquals(inicio.plusDays(1), actual.getFechaProgramada());
        verify(repasoRepository, never()).delete(any(Repaso.class));
    }

    @Test
    void regenerarSinConfirmarConFechasPendientesNoDuplicaNiLimpiaElPlan() {
        Tema tema = new Tema(new Curso("Historia", null), "Revolución", null, LocalDateTime.now());
        Repaso pendiente = new Repaso(tema, LocalDateTime.now().plusDays(1), 1);
        when(temaRepository.findByIdForUpdate(4L)).thenReturn(Optional.of(tema));
        when(repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(4L)).thenReturn(List.of(pendiente));

        service.regenerarRepasosTema(4L, false);

        verify(repasoRepository, never()).save(any(Repaso.class));
        verify(repasoRepository, never()).delete(any(Repaso.class));
    }

    @Test
    void editarInicioNoReiniciaElConteoDeRepasosHechos() {
        Tema tema = new Tema(new Curso("Física", null), "Movimiento", null, LocalDateTime.now().minusDays(7));
        tema.actualizarRepaso(LocalDateTime.now().minusDays(2), 7);

        tema.actualizarDatos("Movimiento uniforme", "Notas", LocalDateTime.now().minusDays(5));

        assertEquals(1, tema.getCantidadRepasos());
        assertEquals(7, tema.getIntervaloDias());
    }

    @Test
    void editarInicioRecalculaPendientesPeroConservaRepasoHecho() {
        LocalDateTime fechaReal = LocalDateTime.of(2026, 12, 16, 10, 0);
        Tema tema = new Tema(new Curso("Física", null), "Movimiento", null, fechaReal.minusDays(8));
        tema.actualizarRepaso(fechaReal, 3);
        Repaso hecho = new Repaso(tema, RespuestaRecuerdo.BIEN, fechaReal, 3);
        List<Repaso> guardados = new ArrayList<>(List.of(
                hecho,
                new Repaso(tema, fechaReal.plusDays(7), 7)
        ));
        when(temaRepository.findByIdForUpdate(3L)).thenReturn(Optional.of(tema));
        when(temaRepository.save(any(Tema.class))).thenAnswer(invocacion -> invocacion.getArgument(0));
        when(repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(3L)).thenAnswer(invocacion -> guardados);
        when(repasoRepository.save(any(Repaso.class))).thenAnswer(invocacion -> {
            Repaso repaso = invocacion.getArgument(0);
            guardados.add(repaso);
            return repaso;
        });
        doAnswer(invocacion -> {
            guardados.remove(invocacion.getArgument(0));
            return null;
        }).when(repasoRepository).delete(any(Repaso.class));
        when(repasoRepository.findFirstByTema_IdOrderByFechaRepasoDesc(isNull())).thenReturn(Optional.of(hecho));

        service.actualizarTema(
                3L,
                new TemaUpdateRequest("Movimiento uniforme", null, LocalDateTime.of(2026, 12, 10, 9, 0))
        );

        assertEquals(true, hecho.isCompletada());
        assertEquals(1, tema.getCantidadRepasos());
        assertEquals(LocalDateTime.of(2026, 12, 19, 10, 0),
                guardados.stream()
                        .filter(repaso -> !repaso.isCompletada())
                        .map(Repaso::getFechaProgramada)
                        .min(LocalDateTime::compareTo)
                        .orElseThrow());
    }

    @Test
    void regenerarDosVecesConservaLoHechoYNoDuplicaFechas() {
        LocalDateTime fechaReal = LocalDateTime.of(2026, 12, 16, 10, 0);
        Tema tema = new Tema(new Curso("Arte", null), "Color", null, fechaReal.minusDays(5));
        tema.actualizarRepaso(fechaReal, 3);
        Repaso hecho = new Repaso(tema, RespuestaRecuerdo.BIEN, fechaReal, 3);
        List<Repaso> guardados = new ArrayList<>(List.of(
                hecho,
                new Repaso(tema, fechaReal.plusDays(7), 7)
        ));
        when(temaRepository.findByIdForUpdate(8L)).thenReturn(Optional.of(tema));
        when(temaRepository.findById(8L)).thenReturn(Optional.of(tema));
        when(temaRepository.save(any(Tema.class))).thenAnswer(invocacion -> invocacion.getArgument(0));
        when(repasoRepository.findAllByTema_IdOrderByFechaProgramadaAsc(8L)).thenAnswer(invocacion -> guardados);
        when(repasoRepository.save(any(Repaso.class))).thenAnswer(invocacion -> {
            Repaso repaso = invocacion.getArgument(0);
            guardados.add(repaso);
            return repaso;
        });
        doAnswer(invocacion -> {
            guardados.remove(invocacion.getArgument(0));
            return null;
        }).when(repasoRepository).delete(any(Repaso.class));

        service.regenerarRepasosTema(8L, true);
        service.regenerarRepasosTema(8L, true);

        assertEquals(7, guardados.size());
        assertEquals(1, guardados.stream().filter(Repaso::isCompletada).count());
        assertEquals(guardados.size(), guardados.stream().map(Repaso::getFechaProgramada).distinct().count());
    }
}
