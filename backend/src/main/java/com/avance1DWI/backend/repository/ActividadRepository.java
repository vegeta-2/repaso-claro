package com.avance1DWI.backend.repository;

import com.avance1DWI.backend.entity.Actividad;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface ActividadRepository extends JpaRepository<Actividad, Long> {
    List<Actividad> findAllByFechaProgramadaOrderByOrdenAscIdAsc(LocalDate fechaProgramada);
    List<Actividad> findAllByFechaProgramadaBetweenOrderByFechaProgramadaAscOrdenAscIdAsc(
            LocalDate desde,
            LocalDate hasta
    );
    List<Actividad> findAllBySerieIdAndFechaProgramadaGreaterThanEqualAndCompletadaFalse(
            Long serieId,
            LocalDate fecha
    );
    List<Actividad> findAllBySerieIdAndFechaOcurrenciaBetween(Long serieId, LocalDate desde, LocalDate hasta);
    boolean existsBySerieIdAndFechaOcurrencia(Long serieId, LocalDate fechaOcurrencia);
}
