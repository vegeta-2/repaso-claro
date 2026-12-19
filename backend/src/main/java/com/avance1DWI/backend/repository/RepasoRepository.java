package com.avance1DWI.backend.repository;

import com.avance1DWI.backend.entity.Repaso;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RepasoRepository extends JpaRepository<Repaso, Long> {
    List<Repaso> findAllByTema_IdOrderByFechaRepasoAsc(Long temaId);
    List<Repaso> findAllByTema_IdOrderByFechaProgramadaAsc(Long temaId);
    java.util.Optional<Repaso> findFirstByTema_IdOrderByFechaRepasoDesc(Long temaId);
}
