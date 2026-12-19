package com.avance1DWI.backend.controller;

import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.InvalidDataAccessResourceUsageException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.Map;
import java.util.Locale;

@RestControllerAdvice
public class ApiExceptionHandler {

    private static final Logger LOGGER = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> manejarValidacion(MethodArgumentNotValidException error) {
        String detalle = error.getBindingResult().getFieldErrors().stream()
                .findFirst()
                .map(campo -> campo.getField() + ": " + campo.getDefaultMessage())
                .orElse("Revisa los datos del formulario.");
        return respuesta(HttpStatus.BAD_REQUEST, detalle);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, String>> manejarFormato(HttpMessageNotReadableException error) {
        return respuesta(
                HttpStatus.BAD_REQUEST,
                "No se pudo leer la fecha y hora. Vuelve a elegirla en el formulario."
        );
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, String>> manejarIntegridad(DataIntegrityViolationException error) {
        LOGGER.error("La base de datos rechazó una operación por una restricción.", error);
        if (esColumnaRespuestaObligatoria(error)) {
            return respuesta(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "La base de datos exige una respuesta para cada repaso. Ejecuta "
                            + "BD-actualizar-repasos-pendientes.sql en phpMyAdmin y vuelve a intentar. "
                            + "El tema no se guardó."
            );
        }
        return respuesta(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "La base de datos rechazó el guardado. Revisa que sus tablas estén actualizadas."
        );
    }

    @ExceptionHandler(DataAccessException.class)
    public ResponseEntity<Map<String, String>> manejarAccesoBaseDatos(DataAccessException error) {
        LOGGER.error("Falló una consulta o actualización de la base de datos.", error);
        return respuesta(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "No se pudo consultar o actualizar MySQL. Comprueba que XAMPP esté iniciado "
                        + "y que las tablas de organizador_repasos estén actualizadas."
        );
    }

    @ExceptionHandler(InvalidDataAccessResourceUsageException.class)
    public ResponseEntity<Map<String, String>> manejarConsultaIncompatible(
            InvalidDataAccessResourceUsageException error
    ) {
        LOGGER.error("La consulta SQL no es compatible con la base de datos activa.", error);
        return respuesta(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "El backend intentó una consulta que no acepta esta versión de MySQL/MariaDB. "
                        + "Reinicia con la versión actualizada del backend. Los temas guardados se conservan."
        );
    }

    private ResponseEntity<Map<String, String>> respuesta(HttpStatus estado, String detalle) {
        return ResponseEntity.status(estado).body(Map.of("detail", detalle));
    }

    private boolean esColumnaRespuestaObligatoria(Throwable error) {
        for (Throwable actual = error; actual != null; actual = actual.getCause()) {
            String mensaje = actual.getMessage();
            if (mensaje == null) continue;
            String normalizado = mensaje.toLowerCase(Locale.ROOT);
            if (normalizado.contains("respuesta")
                    && (normalizado.contains("null") || normalizado.contains("not null"))) {
                return true;
            }
        }
        return false;
    }
}
