package com.avance1DWI.backend.repository;

import com.avance1DWI.backend.entity.Curso;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CursoRepository extends JpaRepository<Curso, Long> {
    List<Curso> findAllByOrderByNombreAsc();
    boolean existsByNombreIgnoreCase(String nombre);
}
