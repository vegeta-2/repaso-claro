package com.avance1DWI.backend;

import com.avance1DWI.backend.dto.CursoRequest;
import com.avance1DWI.backend.dto.RepasoRequest;
import com.avance1DWI.backend.dto.RepasoEstadoRequest;
import com.avance1DWI.backend.dto.TemaRequest;
import com.avance1DWI.backend.controller.RepasoController;
import com.avance1DWI.backend.repasos.RespuestaRecuerdo;
import com.avance1DWI.backend.service.RepasoService;
import org.junit.jupiter.api.Assertions;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@AutoConfigureMockMvc
@SpringBootTest(properties = {
		"spring.datasource.url=jdbc:h2:mem:repasos;MODE=MySQL;DB_CLOSE_DELAY=-1",
		"spring.datasource.driver-class-name=org.h2.Driver",
		"spring.datasource.username=sa",
		"spring.datasource.password=",
		"spring.jpa.hibernate.ddl-auto=create-drop",
		"spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.H2Dialect",
		"CORS_ALLOWED_ORIGINS=https://repaso-claro.vercel.app, https://preview.repaso-claro.example"
})
class BackendApplicationTests {

	@Autowired
	private RepasoService repasoService;
	@Autowired
	private RepasoController repasoController;
	@Autowired
	private CorsConfigurationSource corsConfigurationSource;
	@Autowired
	private MockMvc mockMvc;
	@Autowired
	private ObjectMapper objectMapper;
	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Test
	void contextLoads() {
	}

	@Test
	void programaTodosLosRepasosYConservaElHistorialAlMarcarUnoHecho() {
		var curso = repasoService.crearCurso(new CursoRequest("Curso " + UUID.randomUUID(), null));
		LocalDateTime inicio = LocalDateTime.now().minusHours(2);
		var tema = repasoService.crearTema(new TemaRequest(curso.id(), "Tema de prueba", null, inicio));

		var iniciales = repasoService.listarRepasos(tema.id());
		var recarga = repasoService.listarRepasos(tema.id());

		Assertions.assertEquals(7, iniciales.size());
		Assertions.assertEquals(7, recarga.size());
		Assertions.assertEquals(
				inicio.plusDays(1).truncatedTo(ChronoUnit.MILLIS),
				iniciales.get(0).fechaProgramada().truncatedTo(ChronoUnit.MILLIS)
		);
		Assertions.assertEquals(
				inicio.plusDays(90).truncatedTo(ChronoUnit.MILLIS),
				iniciales.get(6).fechaProgramada().truncatedTo(ChronoUnit.MILLIS)
		);

		LocalDateTime fechaSiguienteOriginal = iniciales.get(1).fechaProgramada();
		repasoService.cambiarEstadoRepaso(
				iniciales.get(0).id(),
				new RepasoEstadoRequest(true, null)
		);
		var actualizados = repasoService.listarRepasos(tema.id());

		Assertions.assertEquals(7, actualizados.size());
		Assertions.assertEquals(1, actualizados.stream().filter(repaso -> repaso.completada()).count());
		var hecho = actualizados.stream().filter(repaso -> repaso.completada()).findFirst().orElseThrow();
		Assertions.assertNull(hecho.respuesta());
		Assertions.assertNotNull(hecho.fechaReal());
		var siguiente = actualizados.stream()
				.filter(repaso -> !repaso.completada() && !repaso.cancelada())
				.findFirst()
				.orElseThrow();
		Assertions.assertEquals(fechaSiguienteOriginal, siguiente.fechaProgramada());
		repasoService.cambiarEstadoRepaso(
				hecho.id(),
				new RepasoEstadoRequest(false, null)
		);
		var corregidos = repasoService.listarRepasos(tema.id());
		Assertions.assertEquals(0, corregidos.stream().filter(repaso -> repaso.completada()).count());
		Assertions.assertEquals(
				fechaSiguienteOriginal.truncatedTo(ChronoUnit.SECONDS),
				corregidos.get(1).fechaProgramada().truncatedTo(ChronoUnit.SECONDS)
		);
	}

	@Test
	void permiteMarcarFechasPasadasYFuturasSinMoverlasYCorregirUnaAntigua() {
		var curso = repasoService.crearCurso(new CursoRequest("Curso " + UUID.randomUUID(), null));
		LocalDateTime inicio = LocalDateTime.now().minusDays(2);
		var tema = repasoService.crearTema(new TemaRequest(curso.id(), "Tema fuera de fecha", null, inicio));
		var antes = repasoService.listarRepasos(tema.id());
		var fechaPasada = antes.get(0);
		var fechaFutura = antes.get(1);
		Assertions.assertTrue(fechaPasada.fechaProgramada().isBefore(LocalDateTime.now()));
		Assertions.assertTrue(fechaFutura.fechaProgramada().isAfter(LocalDateTime.now()));

		LocalDateTime primerClicDesde = LocalDateTime.now().minusSeconds(1);
		repasoService.cambiarEstadoRepaso(
				fechaPasada.id(),
				new RepasoEstadoRequest(true, null)
		);
		LocalDateTime primerClicHasta = LocalDateTime.now().plusSeconds(1);
		repasoService.cambiarEstadoRepaso(
				fechaFutura.id(),
				new RepasoEstadoRequest(true, null)
		);

		var despuesDeMarcar = repasoService.listarRepasos(tema.id());
		Assertions.assertEquals(7, despuesDeMarcar.size());
		var pasadaHecha = despuesDeMarcar.stream()
				.filter(repaso -> repaso.id().equals(fechaPasada.id()))
				.findFirst()
				.orElseThrow();
		var futuraHecha = despuesDeMarcar.stream()
				.filter(repaso -> repaso.id().equals(fechaFutura.id()))
				.findFirst()
				.orElseThrow();
		Assertions.assertTrue(pasadaHecha.completada());
		Assertions.assertTrue(futuraHecha.completada());
		Assertions.assertNull(pasadaHecha.respuesta());
		Assertions.assertEquals(fechaPasada.fechaProgramada(), pasadaHecha.fechaProgramada());
		Assertions.assertEquals(fechaFutura.fechaProgramada(), futuraHecha.fechaProgramada());
		Assertions.assertFalse(pasadaHecha.fechaReal().isBefore(primerClicDesde));
		Assertions.assertFalse(pasadaHecha.fechaReal().isAfter(primerClicHasta));
		Assertions.assertNotNull(futuraHecha.fechaReal());

		repasoService.cambiarEstadoRepaso(
				fechaPasada.id(),
				new RepasoEstadoRequest(false, null)
		);
		var corregidos = repasoService.listarRepasos(tema.id());
		var pasadaCorregida = corregidos.stream()
				.filter(repaso -> repaso.id().equals(fechaPasada.id()))
				.findFirst()
				.orElseThrow();
		var futuraConservada = corregidos.stream()
				.filter(repaso -> repaso.id().equals(fechaFutura.id()))
				.findFirst()
				.orElseThrow();
		Assertions.assertFalse(pasadaCorregida.completada());
		Assertions.assertNull(pasadaCorregida.fechaReal());
		Assertions.assertEquals(fechaPasada.fechaProgramada(), pasadaCorregida.fechaProgramada());
		Assertions.assertTrue(futuraConservada.completada());
		Assertions.assertEquals(fechaFutura.fechaProgramada(), futuraConservada.fechaProgramada());
		Assertions.assertEquals(7, corregidos.size());
	}

	@Test
	void completaElPlanYProgramaElSiguienteSinDuplicarAlRecargar() {
		var curso = repasoService.crearCurso(new CursoRequest("Curso " + UUID.randomUUID(), null));
		var tema = repasoService.crearTema(new TemaRequest(
				curso.id(),
				"Tema de continuidad",
				null,
				LocalDateTime.now().minusDays(2)
		));

		for (int i = 0; i < 7; i++) {
			var pendiente = repasoService.listarRepasos(tema.id()).stream()
					.filter(repaso -> !repaso.completada() && !repaso.cancelada())
					.findFirst()
					.orElseThrow();
			repasoService.cambiarEstadoRepaso(
					pendiente.id(),
					new RepasoEstadoRequest(true, RespuestaRecuerdo.BIEN)
			);
		}

		var alFinal = repasoService.listarRepasos(tema.id());
		var recargado = repasoService.listarRepasos(tema.id());
		Assertions.assertEquals(7, alFinal.size());
		Assertions.assertEquals(7, recargado.size());
		Assertions.assertEquals(7, recargado.stream().filter(repaso -> repaso.completada()).count());
		Assertions.assertEquals(0, recargado.stream().filter(repaso -> !repaso.completada()).count());
	}

	@Test
	void crearTemaLoDejaPersistidoConFechasAlVolverACargarElCurso() {
		var curso = repasoService.crearCurso(new CursoRequest("Curso " + UUID.randomUUID(), null));
		LocalDateTime inicio = LocalDateTime.of(2026, 12, 18, 8, 15);

		var creado = repasoController.crearTema(
				new TemaRequest(curso.id(), "Tema persistente", "Notas", inicio)
		);
		var despuesDeRecargar = repasoController.listarTemas(curso.id());
		var repasos = repasoController.listarRepasos(creado.id());

		Assertions.assertTrue(despuesDeRecargar.stream().anyMatch(tema -> tema.id().equals(creado.id())));
		Assertions.assertEquals(7, repasos.size());
		Assertions.assertEquals(inicio.plusDays(1), repasos.get(0).fechaProgramada());
	}

	@Test
	void creaTemaPorHttpConFechaLocalYDevuelveSuCronogramaCompleto() throws Exception {
		var curso = repasoService.crearCurso(new CursoRequest("Curso HTTP " + UUID.randomUUID(), null));
		String contenido = """
				{"cursoId":%d,"nombre":"Tema HTTP","notas":"Nota breve",
				 "fechaEstudio":"2026-12-18T10:15"}
				""".formatted(curso.id());

		String respuesta = mockMvc.perform(post("/api/temas")
						.contentType(MediaType.APPLICATION_JSON)
						.content(contenido))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.nombre").value("Tema HTTP"))
				.andExpect(jsonPath("$.fechaEstudio").value("2026-12-18T10:15:00"))
				.andReturn()
				.getResponse()
				.getContentAsString();
		JsonNode tema = objectMapper.readTree(respuesta);
		long temaId = tema.get("id").asLong();

		mockMvc.perform(get("/api/temas").param("cursoId", curso.id().toString()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[0].id").value(temaId))
				.andExpect(jsonPath("$[0].nombre").value("Tema HTTP"));
		mockMvc.perform(get("/api/temas/{id}/repasos", temaId))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(7))
				.andExpect(jsonPath("$[0].fechaProgramada").value("2026-12-19T10:15:00"));
	}

	@Test
	void lecturaDeRepasosRegeneraUnPlanVacioConBloqueoCompatibleYSinDuplicar() throws Exception {
		var curso = repasoService.crearCurso(new CursoRequest("Curso regenerar " + UUID.randomUUID(), null));
		var tema = repasoService.crearTema(new TemaRequest(
				curso.id(),
				"Tema sin plan",
				null,
				LocalDateTime.of(2026, 12, 18, 10, 15)
		));
		jdbcTemplate.update("DELETE FROM repasos WHERE tema_id = ?", tema.id());

		mockMvc.perform(get("/api/temas/{id}/repasos", tema.id()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(7));
		mockMvc.perform(get("/api/temas/{id}/repasos", tema.id()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(7));
	}

	@Test
	void explicaElProblemaDeRespuestaObligatoriaYConfirmaElGuardadoTrasCorregirEsquema() throws Exception {
		var curso = repasoService.crearCurso(new CursoRequest("Curso esquema " + UUID.randomUUID(), null));
		String contenido = """
				{"cursoId":%d,"nombre":"Tema tras actualizar SQL",
				 "fechaEstudio":"2026-12-18T10:15"}
				""".formatted(curso.id());

		List<Long> repasosSinRespuesta = jdbcTemplate.queryForList(
				"SELECT id FROM repasos WHERE respuesta IS NULL",
				Long.class
		);
		jdbcTemplate.update("UPDATE repasos SET respuesta = 'BIEN' WHERE respuesta IS NULL");
		jdbcTemplate.execute("ALTER TABLE repasos ALTER COLUMN respuesta SET NOT NULL");
		try {
			mockMvc.perform(post("/api/temas")
							.contentType(MediaType.APPLICATION_JSON)
							.content(contenido))
					.andExpect(status().isInternalServerError())
					.andExpect(jsonPath("$.detail").value(
							containsString("BD-actualizar-repasos-pendientes.sql")
					));
		} finally {
			jdbcTemplate.execute("ALTER TABLE repasos ALTER COLUMN respuesta DROP NOT NULL");
			repasosSinRespuesta.forEach(id ->
					jdbcTemplate.update("UPDATE repasos SET respuesta = NULL WHERE id = ?", id)
			);
		}

		mockMvc.perform(get("/api/temas").param("cursoId", curso.id().toString()))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(0));
		mockMvc.perform(post("/api/temas")
						.contentType(MediaType.APPLICATION_JSON)
						.content(contenido))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.nombre").value("Tema tras actualizar SQL"));
	}

	@Test
	void permiteLosDosNombresLocalesComunesDeVite() {
		var request = new MockHttpServletRequest();
		request.setRequestURI("/api/temas");
		CorsConfiguration cors = corsConfigurationSource.getCorsConfiguration(request);

		Assertions.assertEquals("http://localhost:5173", cors.checkOrigin("http://localhost:5173"));
		Assertions.assertEquals("http://127.0.0.1:5173", cors.checkOrigin("http://127.0.0.1:5173"));
		Assertions.assertEquals("http://[::1]:5173", cors.checkOrigin("http://[::1]:5173"));
		Assertions.assertEquals("http://localhost:5174", cors.checkOrigin("http://localhost:5174"));
		Assertions.assertNull(cors.checkOrigin("https://example.com"));
	}

	@Test
	void permiteOrigenesConfiguradosSeparadosPorComas() {
		var request = new MockHttpServletRequest();
		request.setRequestURI("/api/temas");
		CorsConfiguration cors = corsConfigurationSource.getCorsConfiguration(request);

		Assertions.assertEquals(
				"https://repaso-claro.vercel.app",
				cors.checkOrigin("https://repaso-claro.vercel.app")
		);
		Assertions.assertEquals(
				"https://preview.repaso-claro.example",
				cors.checkOrigin("https://preview.repaso-claro.example")
		);
		Assertions.assertNull(cors.checkOrigin("https://not-allowed.example"));
	}

	@Test
	void permitePreflightDesdeElFrontendPublicado() throws Exception {
		mockMvc.perform(options("/api/cursos")
						.header("Origin", "https://repaso-claro.vercel.app")
						.header("Access-Control-Request-Method", "GET"))
				.andExpect(status().isOk())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
						.header().string(
								"Access-Control-Allow-Origin",
								"https://repaso-claro.vercel.app"
						));
	}

	@Test
	void permitePreflightYMarcarRepasosPasadosOFuturosDesdeVite() throws Exception {
		String origin = "http://localhost:5173";
		mockMvc.perform(options("/api/repasos/1/estado")
						.header("Origin", origin)
						.header("Access-Control-Request-Method", "PUT")
						.header("Access-Control-Request-Headers", "content-type"))
				.andExpect(status().isOk())
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
						.header().string("Access-Control-Allow-Origin", origin))
				.andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
						.header().string("Access-Control-Allow-Methods", containsString("PUT")));

		var curso = repasoService.crearCurso(new CursoRequest("Curso CORS " + UUID.randomUUID(), null));
		var temaFuturo = repasoService.crearTema(new TemaRequest(
				curso.id(), "Repaso futuro", null, LocalDateTime.now()
		));
		var futuro = repasoService.listarRepasos(temaFuturo.id()).get(0);
		var temaPasado = repasoService.crearTema(new TemaRequest(
				curso.id(), "Repaso pasado", null, LocalDateTime.now().minusDays(10)
		));
		var pasado = repasoService.listarRepasos(temaPasado.id()).get(0);
		Assertions.assertTrue(futuro.fechaProgramada().isAfter(LocalDateTime.now()));
		Assertions.assertTrue(pasado.fechaProgramada().isBefore(LocalDateTime.now()));

		for (var repaso : List.of(futuro, pasado)) {
			var respuesta = mockMvc.perform(put("/api/repasos/{id}/estado", repaso.id())
							.header("Origin", origin)
							.contentType(MediaType.APPLICATION_JSON)
							.content("{\"completada\":true,\"respuesta\":null}"))
					.andExpect(status().isOk())
					.andExpect(jsonPath("$.completada").value(true))
					.andExpect(jsonPath("$.fechaReal").isNotEmpty())
					.andReturn();
			LocalDateTime fechaProgramadaDevuelta = LocalDateTime.parse(
					objectMapper.readTree(respuesta.getResponse().getContentAsString())
							.get("fechaProgramada").asText()
			);
			Assertions.assertEquals(
					repaso.fechaProgramada().truncatedTo(ChronoUnit.MICROS),
					fechaProgramadaDevuelta
			);
		}

		Assertions.assertEquals(7, repasoService.listarRepasos(temaFuturo.id()).size());
		Assertions.assertEquals(7, repasoService.listarRepasos(temaPasado.id()).size());
	}

	@Test
	void conservaElBloqueoParaRutasFueraDeLaApiPermitida() throws Exception {
		mockMvc.perform(get("/ruta-no-publica").header("Origin", "http://localhost:5173"))
				.andExpect(status().isForbidden());
	}

}
