package com.avance1DWI.backend.repository;

import com.avance1DWI.backend.entity.Tema;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TemaRepository extends JpaRepository<Tema, Long> {
    @Query(value = "SELECT * FROM temas WHERE id = :id FOR UPDATE", nativeQuery = true)
    java.util.Optional<Tema> findByIdForUpdate(@Param("id") Long id);

    List<Tema> findAllByCurso_IdOrderByFechaSiguienteAsc(Long cursoId);
    List<Tema> findAllByOrderByFechaSiguienteAsc();
}
