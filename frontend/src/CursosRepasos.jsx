import { useEffect, useState } from 'react'
import {
  actualizarCurso,
  actualizarEstadoRepaso,
  actualizarTema,
  cancelarRepaso,
  crearCurso,
  crearTema,
  eliminarCurso,
  eliminarTema,
  listarCursos,
  listarHistorialRepasos,
  listarTemas,
  moverRepaso,
  regenerarRepasos,
} from './repasosApi'
import { crearModeloGraficasCurso } from './cursoGraficas'
import { calcularRachaEstudio, resumirCurso } from './cursoRepasosResumen'
import { coincideFiltroRepaso, estadoRepaso } from './repasoTimeline'
import {
  guardarTemaYConfirmarPersistencia,
  reintentarCargaFechasTema,
} from './guardarTemaCurso'
import {
  guardarCambioRepaso,
  repasoPuedeMarcarse,
  temaConHistorialActualizado,
} from './repasoCheckbox'
import { ordenarRepasosPendientes } from './repasosGlobales'

function ahoraLocal() {
  const ahora = new Date()
  const desfase = ahora.getTimezoneOffset() * 60_000
  return new Date(ahora.getTime() - desfase).toISOString().slice(0, 16)
}

function fechaLegible(fecha) {
  if (!fecha) return 'Sin fecha'
  const valor = new Date(fecha)
  if (Number.isNaN(valor.getTime())) return fecha
  return valor.toLocaleString('es', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function respuestaLabel(respuesta) {
  return {
    NO_RECORDO: 'No lo recordé',
    CON_DUDA: 'Con duda',
    BIEN: 'Bien',
    FACIL: 'Fácil',
  }[respuesta] || 'Sin respuesta'
}

function agruparTemasPorCurso(temas) {
  return (temas || []).reduce((grupos, tema) => {
    const curso = String(tema.cursoId)
    grupos[curso] = [...(grupos[curso] || []), tema]
    return grupos
  }, {})
}

export default function CursosRepasos() {
  const [cursos, setCursos] = useState([])
  const [cursoId, setCursoId] = useState('')
  const [temas, setTemas] = useState([])
  const [temasPorCurso, setTemasPorCurso] = useState({})
  const [historialPorTema, setHistorialPorTema] = useState({})
  const [temaSeleccionadoId, setTemaSeleccionadoId] = useState('')
  const [periodo, setPeriodo] = useState(30)
  const [filtroFechas, setFiltroFechas] = useState('todas')
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [notasVisibles, setNotasVisibles] = useState({})
  const [nuevoCurso, setNuevoCurso] = useState({ nombre: '', descripcion: '' })
  const [nuevoTema, setNuevoTema] = useState({ nombre: '', notas: '', fechaEstudio: ahoraLocal() })
  const [temaPendienteDeConfirmacion, setTemaPendienteDeConfirmacion] = useState(null)
  const [edicionCurso, setEdicionCurso] = useState(null)
  const [edicionTema, setEdicionTema] = useState(null)
  const [verTodosRepasos, setVerTodosRepasos] = useState(false)
  const [cargandoTodos, setCargandoTodos] = useState(false)

  async function cargar() {
    setCargando(true)
    setError('')
    try {
      const listaCursos = await listarCursos()
      setCursos(listaCursos)
      setTemasPorCurso(agruparTemasPorCurso(await listarTemas()))
      const idDisponible = listaCursos.some((curso) => String(curso.id) === cursoId)
        ? cursoId
        : String(listaCursos[0]?.id || '')
      setCursoId(idDisponible)
      await cargarCurso(idDisponible)
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setCargando(false)
    }
  }

  async function seleccionarTemaDeGrupo(id, temaId) {
    setCursoId(String(id))
    setError('')
    try {
      await cargarCurso(String(id))
      setTemaSeleccionadoId(String(temaId))
      document.getElementById(`tema-${temaId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  async function cargarCurso(id) {
    if (!id) {
      setTemas([])
      setHistorialPorTema({})
      setTemaSeleccionadoId('')
      setTemasPorCurso({})
      return
    }
    const listaTemas = await listarTemas(Number(id))
    setTemas(listaTemas)
    setTemasPorCurso((actual) => ({ ...actual, [String(id)]: listaTemas }))
    setTemaSeleccionadoId((actual) =>
      listaTemas.some((tema) => String(tema.id) === actual)
        ? actual
        : String(listaTemas[0]?.id || ''),
    )
    const historial = {}
    await Promise.all(listaTemas.map(async (tema) => {
      historial[tema.id] = await listarHistorialRepasos(tema.id)
    }))
    setHistorialPorTema(historial)
    setTemas(await listarTemas(Number(id)))
  }

  useEffect(() => {
    let vigente = true
    Promise.resolve().then(async () => {
      try {
        const listaCursos = await listarCursos()
        if (!vigente) return
        setCursos(listaCursos)
        const todosLosTemas = await listarTemas()
        if (!vigente) return
        setTemasPorCurso(agruparTemasPorCurso(todosLosTemas))
        setCargando(false)
        if (listaCursos.length > 0) {
          const id = String(listaCursos[0].id)
          setCursoId(id)
          await cargarCurso(id)
        } else {
          setCargando(false)
        }
      } catch (fallo) {
        if (vigente) {
          setError(fallo.message)
          setCargando(false)
        }
      }
    })
    return () => {
      vigente = false
    }
  }, [])

  async function cambiarCurso(id) {
    setCursoId(String(id))
    setError('')
    try {
      await cargarCurso(String(id))
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  async function mostrarTodosRepasos() {
    setCargandoTodos(true)
    setError('')
    try {
      const listaTemas = await listarTemas()
      const historial = {}
      await Promise.all(listaTemas.map(async (tema) => {
        historial[tema.id] = await listarHistorialRepasos(tema.id)
      }))
      setTemasPorCurso(agruparTemasPorCurso(listaTemas))
      setHistorialPorTema(historial)
      setVerTodosRepasos(true)
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setCargandoTodos(false)
    }
  }

  async function guardarCurso(evento) {
    evento.preventDefault()
    setGuardando(true)
    setError('')
    try {
      const creado = await crearCurso(nuevoCurso)
      setNuevoCurso({ nombre: '', descripcion: '' })
      setAviso('Curso creado.')
      await cargar()
      setCursoId(String(creado.id))
      await cargarCurso(creado.id)
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setGuardando(false)
    }
  }

  async function guardarEdicionCurso(evento) {
    evento.preventDefault()
    setGuardando(true)
    try {
      await actualizarCurso(edicionCurso.id, edicionCurso)
      setEdicionCurso(null)
      setAviso('Curso actualizado.')
      await cargar()
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setGuardando(false)
    }
  }

  async function borrarCurso(curso) {
    if (!window.confirm(`¿Quieres borrar el curso "${curso.nombre}" y sus temas?`)) return
    try {
      await eliminarCurso(curso.id)
      setAviso('Curso borrado.')
      await cargar()
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  async function guardarTema(evento) {
    evento.preventDefault()
    if (!cursoId) return
    setGuardando(true)
    setError('')
    setAviso('')
    try {
      const resultado = temaPendienteDeConfirmacion
        && String(temaPendienteDeConfirmacion.cursoId) === String(cursoId)
        ? await reintentarCargaFechasTema({
          pendiente: temaPendienteDeConfirmacion,
          listarTemas,
          listarHistorialRepasos,
        })
        : await guardarTemaYConfirmarPersistencia({
          cursoId,
          tema: nuevoTema,
          crearTema,
          listarTemas,
          listarHistorialRepasos,
        })
      setTemas(resultado.temas)
      setTemasPorCurso((actual) => ({ ...actual, [String(cursoId)]: resultado.temas }))
      setHistorialPorTema(resultado.historialPorTema)
      setTemaSeleccionadoId(String(resultado.tema.id))
      setNuevoTema({ nombre: '', notas: '', fechaEstudio: ahoraLocal() })
      setTemaPendienteDeConfirmacion((actual) =>
        actual && String(actual.cursoId) !== String(cursoId) ? actual : null,
      )
      setAviso('Tema guardado y fechas de repaso calculadas.')
    } catch (fallo) {
      const pendiente = fallo.confirmacionPendiente
      if (pendiente) {
        const temasVisibles = pendiente.temas.length > 0
          ? pendiente.temas
          : [pendiente.tema]
        setTemaPendienteDeConfirmacion(pendiente)
        setTemas(temasVisibles)
        setTemasPorCurso((actual) => ({
          ...actual,
          [String(pendiente.cursoId)]: temasVisibles,
        }))
        setHistorialPorTema((actual) => ({
          ...actual,
          ...pendiente.historialPorTema,
        }))
        setTemaSeleccionadoId(String(pendiente.temaId))
      }
      setError(fallo.message || 'No se pudo guardar el tema. Revisa los datos e inténtalo de nuevo.')
    } finally {
      setGuardando(false)
    }
  }

  async function guardarEdicionTema(evento) {
    evento.preventDefault()
    const temaOriginal = temas.find((tema) => tema.id === edicionTema.id)
    const cambioInicio = temaOriginal
      && edicionTema.fechaEstudio.slice(0, 16) !== temaOriginal.fechaEstudio.slice(0, 16)
    const pendientesTema = (historialPorTema[edicionTema.id] || [])
      .filter((repaso) => !repaso.completada && !repaso.cancelada)
    if (cambioInicio && pendientesTema.length > 0 && !window.confirm(
      'Al cambiar el inicio se recalcularán las fechas pendientes. Se conservarán los repasos hechos y las fechas canceladas. ¿Continuar?',
    )) return
    setGuardando(true)
    try {
      await actualizarTema(edicionTema.id, edicionTema)
      setEdicionTema(null)
      setAviso('Tema actualizado. Las fechas pendientes se volvieron a calcular.')
      await cargarCurso(cursoId)
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setGuardando(false)
    }
  }

  async function borrarTema(tema) {
    if (!window.confirm(`¿Quieres borrar el tema "${tema.nombre}" y su historial?`)) return
    try {
      await eliminarTema(tema.id)
      setAviso('Tema borrado.')
      await cargarCurso(cursoId)
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  async function cambiarCheckboxRepaso(repaso, temaId, marcado) {
    setError('')
    const anterior = historialPorTema[temaId] || []
    if (marcado === repaso.completada || repaso.cancelada) return
    const actualizacionOptimista = anterior.map((item) => item.id === repaso.id
      ? {
        ...item,
        completada: marcado,
        fechaReal: marcado ? ahoraLocal() : null,
        respuesta: null,
      }
      : item)
    const actualizarVista = (filas) => {
      setHistorialPorTema((actual) => ({ ...actual, [temaId]: filas }))
      const temaOrigen = Object.values(temasPorCurso).flat()
        .find((item) => String(item.id) === String(temaId))
        || temas.find((item) => String(item.id) === String(temaId))
      const curso = temaOrigen?.cursoId
      if (curso == null) return
      const claveCurso = String(curso)
      setTemas((actual) => actual.map((item) => String(item.id) === String(temaId)
        ? temaConHistorialActualizado(item, filas)
        : item))
      setTemasPorCurso((actual) => ({
        ...actual,
        [claveCurso]: (actual[claveCurso] || []).map((item) => String(item.id) === String(temaId)
          ? temaConHistorialActualizado(item, filas)
          : item),
      }))
    }

    actualizarVista(actualizacionOptimista)
    setAviso('')
    setGuardando(true)
    try {
      const actualizado = await guardarCambioRepaso(repaso, marcado, actualizarEstadoRepaso)
      const filasConfirmadas = actualizacionOptimista.map((item) => item.id === repaso.id
        ? { ...item, ...actualizado }
        : item)
      actualizarVista(filasConfirmadas)
      if (marcado) setNotasVisibles((actual) => ({ ...actual, [temaId]: false }))
      setAviso(marcado
        ? 'Repaso marcado como hecho. La gráfica se actualizó.'
        : 'Repaso desmarcado. Las fechas se conservaron.')
      if (verTodosRepasos) await mostrarTodosRepasos()
      else await cargarCurso(cursoId)
    } catch (fallo) {
      actualizarVista(anterior)
      setError(fallo.message || 'No se pudo guardar el cambio. Inténtalo otra vez.')
      try {
        if (verTodosRepasos) await mostrarTodosRepasos()
        else await cargarCurso(cursoId)
      } catch (falloCarga) {
        setError(`${fallo.message || 'No se pudo guardar el cambio.'} Además, no se pudo actualizar la página: ${falloCarga.message}`)
      }
    } finally {
      setGuardando(false)
    }
  }

  async function moverFecha(repasoId, nuevaFecha) {
    if (!nuevaFecha) return
    try {
      await moverRepaso(repasoId, nuevaFecha)
      setAviso('Fecha del repaso movida.')
      await cargarCurso(cursoId)
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  async function cancelarFecha(repasoId) {
    try {
      await cancelarRepaso(repasoId)
      setAviso('Fecha cancelada. Puedes volver a generar las fechas.')
      await cargarCurso(cursoId)
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  async function regenerar(temaId) {
    const pendientesTema = (historialPorTema[temaId] || []).filter(
      (repaso) => !repaso.completada && !repaso.cancelada,
    ).length
    if (pendientesTema > 0 && !window.confirm(
      'Se recalcularán solo las fechas pendientes. Los repasos hechos y sus respuestas se conservarán. ¿Continuar?',
    )) return
    try {
      await regenerarRepasos(temaId, pendientesTema > 0)
      setAviso(pendientesTema > 0
        ? 'Fechas pendientes recalculadas; el historial quedó intacto.'
        : 'Fechas futuras listas desde el inicio o el último repaso real.')
      await cargarCurso(cursoId)
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  const hoy = new Date()
  const hoyIso = nowIsoDate(hoy)
  const resumen = resumirCurso(temas, historialPorTema, hoy)
  const todosLosRepasos = Object.values(historialPorTema).flat()
  const completados = todosLosRepasos.filter((repaso) => repaso.completada)
  const pendientes = todosLosRepasos.filter((repaso) => !repaso.completada && !repaso.cancelada)
  const repasosDeHoy = temas.flatMap((tema) => (
    (historialPorTema[tema.id] || [])
      .filter((repaso) => {
        const estado = estadoRepaso(repaso, hoy)
        return !repaso.completada && !repaso.cancelada && (estado === 'Hoy' || estado === 'Vencida')
      })
      .map((repaso) => ({ tema, repaso, estado: estadoRepaso(repaso, hoy) }))
  )).sort((a, b) => new Date(a.repaso.fechaProgramada) - new Date(b.repaso.fechaProgramada))
  const completitud = resumen.completitud
  const fechasCompletadas = [...new Set(completados
    .map((repaso) => repaso.fechaReal?.slice(0, 10))
    .filter(Boolean))]
  const racha = calcularRachaEstudio(fechasCompletadas, hoy)

  const modeloGraficas = crearModeloGraficasCurso(temas, historialPorTema, hoyIso, periodo)
  const retencionPromedio = modeloGraficas.seriesTemas.length
    ? Math.round(modeloGraficas.seriesTemas
      .reduce((total, serie) => total + serie.curva.retencionHoy, 0)
      / modeloGraficas.seriesTemas.length * 100)
    : null

  const proximosHitos = pendientes
    .filter((repaso) => {
      const estado = estadoRepaso(repaso, hoy)
      return estado === 'Hoy' || estado === 'Futura'
    })
    .sort((a, b) => new Date(a.fechaProgramada) - new Date(b.fechaProgramada))
    .slice(0, 3)
  const temasGlobales = Object.values(temasPorCurso).flat()
    .filter((tema, indice, lista) => lista.findIndex((item) => String(item.id) === String(tema.id)) === indice)
  const listaGlobalPendientes = ordenarRepasosPendientes(cursos, temasGlobales, historialPorTema)

  return (
    <section className="page-view course-review-page">
      <section className="welcome">
        <div>
          <p className="eyebrow">CURSOS Y REPASOS</p>
          <h1>Recupera lo aprendido,<br /><span>una fecha a la vez.</span></h1>
          <p className="welcome-copy">Primero estudiaste un tema. Ahora intenta recordarlo antes de mirar las notas.</p>
        </div>
        <div className="welcome-note"><span className="note-icon">✳</span><p>Las fechas se calculan automáticamente. Marca cada una al terminar para actualizar tu progreso y la gráfica.</p></div>
      </section>

      {error && <div className="notice error-notice" role="alert">{error}</div>}
      {aviso && <div className="notice success-notice" role="status">{aviso}</div>}

      <div className="all-reviews-toolbar">
        {verTodosRepasos ? (
          <button className="button button-outline" disabled={cargandoTodos} onClick={() => setVerTodosRepasos(false)} type="button">
            ← Volver a cursos
          </button>
        ) : (
          <button className="button button-outline" disabled={cargandoTodos} onClick={mostrarTodosRepasos} type="button">
            {cargandoTodos ? 'Cargando repasos…' : 'Todos los repasos'}
          </button>
        )}
      </div>

      {verTodosRepasos ? (
        <section className="panel all-reviews-panel" aria-labelledby="all-reviews-title">
          <div className="panel-heading">
            <div><p className="eyebrow">TODOS LOS CURSOS</p><h2 id="all-reviews-title">Repasos pendientes</h2></div>
            <span className="due-pill">{listaGlobalPendientes.length} pendientes</span>
          </div>
          {listaGlobalPendientes.length === 0 ? (
            <p className="empty-copy">{temasGlobales.length ? 'No tienes repasos pendientes.' : 'Todavía no hay temas con fechas de repaso.'}</p>
          ) : (
            <ul className="all-reviews-list">
              {listaGlobalPendientes.map(({ curso, tema, repaso }) => (
                <li className="all-review-row" key={repaso.id}>
                  <div className="all-review-details">
                    <strong>{curso?.nombre || tema.cursoNombre || 'Curso'}</strong>
                    <span>{tema.nombre}</span>
                    <time dateTime={repaso.fechaProgramada}>{fechaLegible(repaso.fechaProgramada)}</time>
                    <small className={`timeline-status ${estadoRepaso(repaso, hoy).toLowerCase()}`}>
                      {estadoRepaso(repaso, hoy)}
                    </small>
                  </div>
                  <button
                    aria-checked={repaso.completada}
                    aria-label={`Marcar como hecho: ${curso?.nombre || tema.cursoNombre || 'Curso'}, ${tema.nombre}, ${fechaLegible(repaso.fechaProgramada)}`}
                    className="review-checkbox-button"
                    disabled={!repasoPuedeMarcarse(repaso, guardando)}
                    onClick={() => cambiarCheckboxRepaso(repaso, tema.id, true)}
                    role="checkbox"
                    type="button"
                  />
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <>
      <section className="summary-grid" aria-label="Resumen del curso">
        <article className="summary-card"><span className="summary-icon">▤</span><div><strong>{temas.length}</strong><span>Temas estudiados</span></div></article>
        <article className="summary-card summary-today"><span className="summary-icon">◷</span><div><strong>{repasosDeHoy.length}</strong><span>Por repasar hoy o atrasado</span></div></article>
        <article className="summary-card"><span className="summary-icon">◌</span><div><strong>{retencionPromedio === null ? '—' : `${retencionPromedio}%`}</strong><span>Retención estimada</span></div></article>
        <article className="summary-card"><span className="summary-icon">✓</span><div><strong>{completitud}%</strong><span>Repasos cumplidos</span></div></article>
        <article className="summary-card"><span className="summary-icon">→</span><div><strong className="summary-next">{proximosHitos[0] ? fechaLegible(proximosHitos[0].fechaProgramada) : 'Sin fecha'}</strong><span>Próximo hito</span></div></article>
      </section>

      <section className="panel today-reviews-panel" aria-labelledby="today-reviews-title">
        <div className="panel-heading">
          <div><p className="eyebrow">TU SIGUIENTE PASO</p><h2 id="today-reviews-title">Repasos de hoy y atrasados</h2></div>
          <span className="due-pill">{repasosDeHoy.length} pendientes</span>
        </div>
        {repasosDeHoy.length === 0 ? (
          <p className="empty-copy">{temas.length ? 'No tienes repasos pendientes para hoy.' : 'Agrega un curso y un tema para empezar.'}</p>
        ) : (
          <ul className="today-review-list">
            {repasosDeHoy.map(({ tema, repaso, estado }) => (
                <li className="today-review-item" key={repaso.id}>
                  <div className="today-review-copy">
                    <strong>{tema.nombre}</strong>
                    <span>{cursos.find((curso) => String(curso.id) === cursoId)?.nombre} · {fechaLegible(repaso.fechaProgramada)}</span>
                    <span className={`timeline-status ${estado.toLowerCase()}`}>{estado}</span>
                  </div>
                  <label className="review-checkbox-label today-review-check">
                    <input
                      aria-label={`Marcar repaso como hecho: ${tema.nombre}, ${fechaLegible(repaso.fechaProgramada)}`}
                      checked={repaso.completada}
                      disabled={guardando}
                      onChange={(evento) => cambiarCheckboxRepaso(repaso, tema.id, evento.target.checked)}
                      type="checkbox"
                    />
                    <span>Marcar como hecho</span>
                  </label>
                </li>
            ))}
          </ul>
        )}
      </section>

      <div className="workspace-grid">
        <aside className="sidebar">
          <section className="panel courses-panel">
            <div className="panel-heading"><div><p className="eyebrow">MIS CURSOS</p><h2>Crea y elige</h2></div><span className="count-pill">{cursos.length}</span></div>
            {cargando ? <p className="muted">Cargando cursos…</p> : (
              <ul className="course-list">
                {cursos.map((curso) => (
                  <li key={curso.id}>
                    <button className={`course-choice ${cursoId === String(curso.id) ? 'selected' : ''}`} onClick={() => cambiarCurso(curso.id)} type="button">
                      <span className="course-dot">{curso.nombre.slice(0, 1).toUpperCase()}</span><span className="course-name">{curso.nombre}</span>
                    </button>
                    <button className="edit-course" onClick={() => setEdicionCurso({ id: curso.id, nombre: curso.nombre, descripcion: curso.descripcion || '' })} type="button" aria-label={`Editar ${curso.nombre}`}>⋯</button>
                    <button className="delete-course" onClick={() => borrarCurso(curso)} type="button" aria-label={`Borrar ${curso.nombre}`}>×</button>
                  </li>
                ))}
              </ul>
            )}
            {!cargando && cursos.length === 0 && <p className="empty-copy">Aún no tienes cursos.</p>}
            {edicionCurso ? (
              <form className="course-form" onSubmit={guardarEdicionCurso}>
                <label>Editar curso</label>
                <input aria-label="Nombre del curso" maxLength="120" required value={edicionCurso.nombre} onChange={(evento) => setEdicionCurso({ ...edicionCurso, nombre: evento.target.value })} />
                <input aria-label="Descripción del curso" maxLength="500" value={edicionCurso.descripcion} onChange={(evento) => setEdicionCurso({ ...edicionCurso, descripcion: evento.target.value })} />
                <div className="inline-actions"><button className="button button-primary" disabled={guardando} type="submit">Guardar</button><button className="button button-outline" type="button" onClick={() => setEdicionCurso(null)}>Cancelar</button></div>
              </form>
            ) : (
              <form className="course-form" onSubmit={guardarCurso}>
                <label htmlFor="course-name">Agregar un curso</label>
                <input id="course-name" maxLength="120" required placeholder="Ej. Biología" value={nuevoCurso.nombre} onChange={(evento) => setNuevoCurso({ ...nuevoCurso, nombre: evento.target.value })} />
                <input aria-label="Descripción del curso" maxLength="500" placeholder="Descripción opcional" value={nuevoCurso.descripcion} onChange={(evento) => setNuevoCurso({ ...nuevoCurso, descripcion: evento.target.value })} />
                <button className="button button-outline" disabled={guardando} type="submit">+ Crear curso</button>
              </form>
            )}
          </section>
          <section className="panel motivation-panel">
            <p className="eyebrow">TU PROGRESO</p>
            <div className="motivation-number"><strong>{racha}</strong><span>día(s) seguidos con una recuperación</span></div>
            <div className="progress-track"><span style={{ width: `${completitud}%` }} /></div>
            <p>{completitud}% de los repasos programados están completados.</p>
            {proximosHitos.length > 0 && <div className="next-milestones"><strong>Próximos hitos</strong>{proximosHitos.map((item) => <span key={item.id}>{fechaLegible(item.fechaProgramada)}</span>)}</div>}
          </section>
        </aside>

        <section className="main-column">
          <section className="panel add-topic-panel">
            <div className="panel-heading"><div><p className="eyebrow">PASO 2 · AGREGA EL TEMA</p><h2>{edicionTema ? 'Editar tema' : 'Estudié este tema'}</h2></div><span className="add-icon">＋</span></div>
            {edicionTema ? (
              <form className="topic-form" onSubmit={guardarEdicionTema}>
                <label>Nombre del tema<input maxLength="160" required value={edicionTema.nombre} onChange={(evento) => setEdicionTema({ ...edicionTema, nombre: evento.target.value })} /></label>
                <label>Inicio exacto<input required type="datetime-local" value={edicionTema.fechaEstudio.slice(0, 16)} onChange={(evento) => setEdicionTema({ ...edicionTema, fechaEstudio: evento.target.value })} /></label>
                <label className="notes-field">Notas opcionales<textarea maxLength="2000" rows="3" value={edicionTema.notas || ''} onChange={(evento) => setEdicionTema({ ...edicionTema, notas: evento.target.value })} /></label>
                <div className="inline-actions"><button className="button button-primary" disabled={guardando} type="submit">Guardar cambios</button><button className="button button-outline" type="button" onClick={() => setEdicionTema(null)}>Cancelar</button></div>
              </form>
            ) : (
              <form className="topic-form" onSubmit={guardarTema}>
                {!cursoId ? <p className="empty-copy">Primero crea o elige un curso.</p> : <>
                  <label>Nombre del tema<input disabled={Boolean(temaPendienteDeConfirmacion && String(temaPendienteDeConfirmacion.cursoId) === String(cursoId))} maxLength="160" required placeholder="Ej. Fotosíntesis" value={nuevoTema.nombre} onChange={(evento) => setNuevoTema({ ...nuevoTema, nombre: evento.target.value })} /></label>
                  <label>Fecha y hora en que empezaste o estudiaste<input disabled={Boolean(temaPendienteDeConfirmacion && String(temaPendienteDeConfirmacion.cursoId) === String(cursoId))} required type="datetime-local" value={nuevoTema.fechaEstudio} onChange={(evento) => setNuevoTema({ ...nuevoTema, fechaEstudio: evento.target.value })} /></label>
                  <label className="notes-field">Nota breve <span>(opcional)</span><textarea disabled={Boolean(temaPendienteDeConfirmacion && String(temaPendienteDeConfirmacion.cursoId) === String(cursoId))} maxLength="2000" rows="3" placeholder="Idea clave o concepto para comprobar después…" value={nuevoTema.notas} onChange={(evento) => setNuevoTema({ ...nuevoTema, notas: evento.target.value })} /></label>
                  <button className="button button-primary" disabled={guardando || !cursoId} type="submit">
                    {temaPendienteDeConfirmacion && String(temaPendienteDeConfirmacion.cursoId) === String(cursoId)
                      ? 'Reintentar carga de fechas →'
                      : 'Guardar tema y calcular fechas →'}
                  </button>
                </>}
              </form>
            )}
          </section>

          <section className="panel review-panel">
            <div className="panel-heading review-heading"><div><p className="eyebrow">TEMAS Y FECHAS</p><h2>{cursoId ? 'Plan de recuperación' : 'Selecciona un curso'}</h2></div><span className="due-pill">{pendientes.length} pendientes</span></div>
            {temas.length === 0 ? (
              <div className="empty-state"><span>✎</span><h3>Agrega tu primer tema</h3><p>El sistema calculará las próximas fechas desde la hora indicada.</p></div>
            ) : (
              <div className="topic-review-list">
                {temas.map((tema) => {
                  const historial = historialPorTema[tema.id] || []
                  const visibles = historial.filter((repaso) => coincideFiltroRepaso(repaso, filtroFechas))
                  return (
                    <article className="topic-review-card" id={`tema-${tema.id}`} key={tema.id}>
                      <div className="topic-card-heading">
                        <div><h3>{tema.nombre}</h3><p>Inicio: {fechaLegible(tema.fechaEstudio)} · Próximo: {fechaLegible(tema.fechaSiguiente)}</p></div>
                        <div className="topic-card-actions">
                          <button className="small-action" type="button" onClick={() => setEdicionTema({ id: tema.id, nombre: tema.nombre, notas: tema.notas || '', fechaEstudio: tema.fechaEstudio })}>Editar</button>
                          <button className="small-action danger-action" type="button" onClick={() => borrarTema(tema)}>Eliminar</button>
                        </div>
                      </div>
                      <div className="active-review">
                        <button className="answer-button" type="button" onClick={() => setNotasVisibles((actual) => ({ ...actual, [tema.id]: !actual[tema.id] }))}>
                          {notasVisibles[tema.id] ? 'Ocultar notas' : 'Intenta recordar antes de ver las notas'}
                        </button>
                        {notasVisibles[tema.id] && <p className="topic-notes">{tema.notas || 'No agregaste notas para este tema.'}</p>}
                      </div>
                      <div className="scheduled-list">
                        <div className="timeline-toolbar">
                          <div><strong>Fechas de repaso</strong><small className="timeline-hint">Puedes marcar cualquier fecha.</small></div>
                          <label>Ver
                            <select value={filtroFechas} onChange={(evento) => setFiltroFechas(evento.target.value)}>
                              <option value="todas">Todas</option>
                              <option value="pendientes">Pendientes</option>
                              <option value="hoy">Hoy</option>
                              <option value="vencidas">Vencidas</option>
                              <option value="hechas">Hechas</option>
                            </select>
                          </label>
                        </div>
                        {historial.length === 0 && <p className="empty-copy">Aún no hay fechas de repaso registradas.</p>}
                        {visibles.map((repaso) => {
                          const estado = estadoRepaso(repaso)
                          return (
                              <div className={`scheduled-row ${repaso.cancelada ? 'cancelled' : ''} ${repaso.completada ? 'is-completed' : ''}`} key={repaso.id}>
                                <button
                                  aria-checked={repaso.completada}
                                  aria-label={`${repaso.completada ? 'Marcar pendiente' : 'Marcar hecho'}: repaso programado ${fechaLegible(repaso.fechaProgramada)} de ${tema.nombre}`}
                                  className={`review-checkbox-button ${repaso.completada ? 'checked' : ''}`}
                                  disabled={!repasoPuedeMarcarse(repaso, guardando)}
                                  onClick={() => cambiarCheckboxRepaso(repaso, tema.id, !repaso.completada)}
                                  role="checkbox"
                                  type="button"
                                >{repaso.completada ? '✓' : ''}</button>
                                <div className="scheduled-row-details">
                                  <strong>Programada: {fechaLegible(repaso.fechaProgramada)}</strong>
                                  <span className={`timeline-status ${estado.toLowerCase()}`}>{estado}</span>
                                  {repaso.completada && repaso.respuesta && <span>Valoración: {respuestaLabel(repaso.respuesta)}</span>}
                                  {repaso.completada && <span>Marcada como hecha: {fechaLegible(repaso.fechaReal)}</span>}
                                </div>
                                {!repaso.completada && !repaso.cancelada && <>
                                  <input aria-label={`Cambiar fecha para ${tema.nombre}`} type="datetime-local" onBlur={(evento) => {
                                    if (evento.target.value && evento.target.value !== repaso.fechaProgramada?.slice(0, 16)) {
                                      moverFecha(repaso.id, evento.target.value)
                                    }
                                  }} defaultValue={repaso.fechaProgramada?.slice(0, 16)} />
                                  <button className="small-action" type="button" onClick={() => cancelarFecha(repaso.id)}>Cancelar</button>
                                </>}
                              </div>
                          )
                        })}
                        {visibles.length === 0 && historial.length > 0 && <p className="empty-copy">No hay fechas con este filtro.</p>}
                        <button className="small-action regenerate" type="button" onClick={() => regenerar(tema.id)}>Regenerar fechas futuras</button>
                        <p className="regenerate-help">Conserva el historial; solo cambia fechas pendientes.</p>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>

          {temas.length > 0 && (
            <>
              <section className="panel course-chart">
                <div className="panel-heading">
                  <div><p className="eyebrow">GRÁFICA DEL CURSO</p><h2>Resumen de {cursos.find((curso) => String(curso.id) === cursoId)?.nombre}</h2></div>
                  <span className="retention-pill">
                    {modeloGraficas.seriesTemas.length
                      ? `${Math.round(modeloGraficas.seriesTemas.reduce((suma, serie) => suma + serie.curva.retencionHoy, 0) / modeloGraficas.seriesTemas.length * 100)}% estimado`
                      : 'Sin datos'}
                  </span>
                </div>
                <div className="chart-controls">
                  <label>Curso<select value={cursoId} onChange={(evento) => cambiarCurso(evento.target.value)}>{cursos.map((curso) => <option key={curso.id} value={curso.id}>{curso.nombre}</option>)}</select></label>
                  <label>Destacar tema<select value={temaSeleccionadoId} onChange={(evento) => setTemaSeleccionadoId(evento.target.value)}><option value="todos">Todos los temas</option>{temas.map((tema) => <option key={tema.id} value={tema.id}>{tema.nombre}</option>)}</select></label>
                  <label>Periodo<select value={periodo} onChange={(evento) => setPeriodo(Number(evento.target.value))}><option value="30">30 días</option><option value="60">60 días</option><option value="90">90 días</option></select></label>
                </div>
                <div className="course-progress-bars" aria-label="Resumen del curso">
                  {[
                    ['Temas', modeloGraficas.resumen.temasEstudiados, '#7fa68b'],
                    ['Hechos', modeloGraficas.resumen.completados, '#4f8869'],
                    ['Vencidos', modeloGraficas.resumen.vencidos, '#c58a65'],
                    ['Próximos', modeloGraficas.resumen.pendientes - modeloGraficas.resumen.vencidos, '#7e9dac'],
                  ].map(([nombre, valor, color]) => (
                    <div className="progress-stat" key={nombre}>
                      <div><span>{nombre}</span><strong>{valor}</strong></div>
                      <div className="progress-track"><span style={{ width: `${Math.min(100, valor / Math.max(1, temas.length + todosLosRepasos.length) * 100)}%`, background: color }} /></div>
                    </div>
                  ))}
                </div>
                <GraficaCursoGeneral
                  series={modeloGraficas.seriesTemas}
                  puntosGenerales={modeloGraficas.puntosGenerales}
                  temaDestacadoId={temaSeleccionadoId}
                  periodo={periodo}
                />
                <p className="curve-disclaimer">Promedio estimado de los temas de este curso. Los puntos muestran repasos previstos y hechos; no es una medición exacta de memoria.</p>
              </section>

              {modeloGraficas.seriesTemas.map((serie) => (
                <section className={`panel individual-course-chart ${String(serie.tema.id) === temaSeleccionadoId ? 'focused-chart' : ''}`} key={serie.tema.id}>
                  <div className="panel-heading">
                    <div><p className="eyebrow">GRÁFICA DEL TEMA</p><h2>{serie.tema.nombre}</h2></div>
                    <span className="retention-pill">{Math.round(serie.curva.retencionHoy * 100)}% estimado hoy</span>
                  </div>
                  <GraficaTema serie={serie} periodo={periodo} />
                  <p className="curve-disclaimer">Estimación educativa desde el inicio o último repaso real. No mide la memoria exacta.</p>
                </section>
              ))}
            </>
          )}

          <section className="panel grouped-courses-panel">
            <div className="panel-heading">
              <div><p className="eyebrow">BIBLIOTECA DE ESTUDIO</p><h2>Cursos y sus temas</h2></div>
              <span className="count-pill">{cursos.length} cursos</span>
            </div>
            {cursos.length === 0 ? (
              <p className="empty-copy">Aún no tienes cursos.</p>
            ) : (
              <div className="grouped-course-list">
                {cursos.map((curso) => {
                  const temasDelCurso = temasPorCurso[String(curso.id)] || []
                  return (
                    <details className="grouped-course" key={curso.id} open={String(curso.id) === cursoId}>
                      <summary>
                        <span>{curso.nombre}</span>
                        <span className="grouped-course-count">{temasDelCurso.length} temas</span>
                      </summary>
                      {temasDelCurso.length === 0 ? (
                        <p className="empty-copy grouped-empty">Aún no hay temas en este curso.</p>
                      ) : (
                        <ul>
                          {temasDelCurso.map((tema) => (
                            <li key={tema.id}>
                              <button
                                aria-label={`Ver ${tema.nombre} del curso ${curso.nombre}`}
                                className="grouped-topic-link"
                                onClick={() => seleccionarTemaDeGrupo(curso.id, tema.id)}
                                type="button"
                              >
                                <span>{tema.nombre}</span>
                                <small>Inicio {fechaLegible(tema.fechaEstudio)} · Próximo {fechaLegible(tema.fechaSiguiente)}</small>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </details>
                  )
                })}
              </div>
            )}
          </section>

          <details className="panel learning-note">
            <summary>¿Cómo se eligen las fechas y esta gráfica?</summary>
            <p>Las fechas parten del inicio que indicaste: 1, 3, 7, 14, 30, 60 y 90 días. Una respuesta difícil vuelve a intervalos más cortos; una fácil puede avanzar. Puedes mover o cancelar una fecha individual.</p>
            <p>La gráfica combina el progreso real de tus repasos con una estimación simple de retención. No usa las actividades diarias ni compite con otros estudiantes.</p>
          </details>
        </section>
      </div>
        </>
      )}
    </section>
  )
}

function nowIsoDate(fecha) {
  const ano = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

function diasCalendarioEntre(desde, hasta) {
  if (!desde || !hasta) return Number.NaN
  const toUtc = (fecha) => {
    const [ano, mes, dia] = fecha.slice(0, 10).split('-').map(Number)
    return Date.UTC(ano, mes - 1, dia)
  }
  return Math.round((toUtc(hasta) - toUtc(desde)) / 86_400_000)
}

function posicionX(dia, diasHaciaAtras, periodo, margen, anchoGrafico) {
  const rango = Math.max(1, diasHaciaAtras + periodo)
  return margen + ((dia + diasHaciaAtras) / rango) * anchoGrafico
}

function puntosCurva(serie, segmento, diasHaciaAtras, periodo, margen, anchoGrafico, altoGrafico) {
  return serie.curva.puntos
    .map((punto) => ({ ...punto, diaRelativo: punto.dia - serie.diasTranscurridos }))
    .filter((punto) => punto.diaRelativo >= -diasHaciaAtras
      && punto.diaRelativo <= periodo
      && (segmento === 'past' ? punto.diaRelativo <= 0 : punto.diaRelativo >= 0))
    .map((punto) => {
      const x = posicionX(punto.diaRelativo, diasHaciaAtras, periodo, margen, anchoGrafico)
      const y = margen + (1 - punto.retencion) * altoGrafico
      return `${x},${y}`
    })
    .join(' ')
}

function etiquetaDia(dia) {
  if (dia === 0) return 'Hoy'
  return dia < 0 ? `Hace ${Math.abs(dia)} d` : `+${dia} d`
}

function GraficaCursoGeneral({ series, puntosGenerales, temaDestacadoId, periodo }) {
  const ancho = 620
  const alto = 240
  const margen = 38
  const anchoGrafico = ancho - margen * 2
  const altoGrafico = alto - margen * 2
  const diasHaciaAtras = Math.abs(puntosGenerales[0]?.dia || 0)
  const ticks = [...new Set([-diasHaciaAtras, 0, Math.round(periodo / 2), periodo])]
  const colores = ['#4f8869', '#547ea1', '#bb7c4c', '#8870aa', '#b25d78', '#5a9294', '#8e8d4d']
  return (
    <div>
      <div className="chart-legend">
        <span><i className="average-key" />Promedio del curso</span>
        <span><i className="past-key" />Pasado</span>
        <span><i className="projection-key" />Proyección</span>
        <span><i className="done-key" />Repaso hecho</span>
        <span><i className="planned-key" />Repaso pendiente</span>
        {series.map((serie, index) => (
          <span key={serie.tema.id} className={String(serie.tema.id) === temaDestacadoId ? 'legend-highlight' : ''}>
            <i style={{ background: colores[index % colores.length] }} />{serie.tema.nombre}
          </span>
        ))}
      </div>
      <div className="chart-wrap" role="img" aria-label="Retención estimada promedio y curvas de temas de este curso">
        <svg viewBox={`0 0 ${ancho} ${alto}`}>
          {[0, 25, 50, 75, 100].map((valor) => {
            const y = margen + ((100 - valor) / 100) * altoGrafico
            return <g key={valor}><line x1={margen} x2={ancho - margen} y1={y} y2={y} className="chart-grid" /><text x={margen - 8} y={y + 3} textAnchor="end" className="chart-label">{valor}%</text></g>
          })}
          {ticks.map((dia) => {
            const x = posicionX(dia, diasHaciaAtras, periodo, margen, anchoGrafico)
            return <g key={dia}><title>{etiquetaDia(dia)}</title><text x={x} y={alto - 6} textAnchor="middle" className="chart-label">{etiquetaDia(dia)}</text></g>
          })}
          <line
            x1={posicionX(0, diasHaciaAtras, periodo, margen, anchoGrafico)}
            x2={posicionX(0, diasHaciaAtras, periodo, margen, anchoGrafico)}
            y1={margen}
            y2={alto - margen}
            className="today-line"
          />
          <text x={posicionX(0, diasHaciaAtras, periodo, margen, anchoGrafico) + 4} y={margen + 10} className="today-chart-label">Hoy</text>
          {series.map((serie, index) => {
            const puntosPasados = puntosCurva(serie, 'past', diasHaciaAtras, periodo, margen, anchoGrafico, altoGrafico)
            const puntosProyectados = puntosCurva(serie, 'projection', diasHaciaAtras, periodo, margen, anchoGrafico, altoGrafico)
            const destacado = temaDestacadoId === 'todos' || String(serie.tema.id) === temaDestacadoId
            return (
              <g key={serie.tema.id} opacity={destacado ? 1 : .45}>
                <polyline
                  points={puntosPasados}
                  fill="none"
                  stroke={colores[index % colores.length]}
                  strokeWidth={destacado ? 2.5 : 1.5}
                >
                  <title>{`${serie.tema.nombre}: pasado estimado`}</title>
                </polyline>
                <polyline
                  points={puntosProyectados}
                  className="chart-projection-line"
                  fill="none"
                  stroke={colores[index % colores.length]}
                  strokeWidth={destacado ? 2.5 : 1.5}
                >
                  <title>{`${serie.tema.nombre}: proyección estimada`}</title>
                </polyline>
              </g>
            )
          })}
          {['past', 'projection'].map((segmento) => (
            <polyline
              key={segmento}
              points={puntosGenerales
                .filter((punto) => punto.retencion !== null && (segmento === 'past' ? punto.dia <= 0 : punto.dia >= 0))
                .map((punto) => {
                  const x = posicionX(punto.dia, diasHaciaAtras, periodo, margen, anchoGrafico)
                  const y = margen + (1 - punto.retencion) * altoGrafico
                  return `${x},${y}`
                })
                .join(' ')}
              className={segmento === 'past' ? 'course-average-line' : 'course-average-line chart-projection-line'}
            >
              <title>{segmento === 'past' ? 'Promedio estimado del pasado' : 'Proyección promedio estimada'}</title>
            </polyline>
          ))}
          {series.flatMap((serie) => {
            return serie.repasos.map((repaso) => {
              if (repaso.cancelada) return null
              const fecha = repaso.completada ? repaso.fechaReal : repaso.fechaProgramada
              const ancla = serie.tema.fechaUltimoRepaso || serie.tema.fechaEstudio
              const dia = diasCalendarioEntre(ancla, fecha)
              const diaRelativo = dia - serie.diasTranscurridos
              if (diaRelativo < -diasHaciaAtras || diaRelativo > periodo) return null
              const punto = serie.curva.puntos.find((item) => item.dia === dia)
              const x = posicionX(diaRelativo, diasHaciaAtras, periodo, margen, anchoGrafico)
              const y = repaso.completada
                ? margen
                : margen + (1 - (punto?.retencion ?? 1)) * altoGrafico
              return (
                <circle
                  key={`${serie.tema.id}-${repaso.id}`}
                  cx={x}
                  cy={y}
                  r={repaso.completada ? 5 : 4}
                  className={`review-marker ${repaso.completada ? 'done' : 'planned'}`}
                  tabIndex="0"
                >
                  <title>{`${serie.tema.nombre} · ${estadoRepaso(repaso)} · ${repaso.completada ? `marcada ${fechaLegible(repaso.fechaReal)}, programada ${fechaLegible(repaso.fechaProgramada)}` : `programada ${fechaLegible(repaso.fechaProgramada)}`}${repaso.respuesta ? ` · ${respuestaLabel(repaso.respuesta)}` : ''}`}</title>
                </circle>
              )
            })
          })}
        </svg>
      </div>
    </div>
  )
}

function GraficaTema({ serie, periodo }) {
  const ancho = 620
  const alto = 220
  const margen = 38
  const anchoGrafico = ancho - margen * 2
  const altoGrafico = alto - margen * 2
  const diasHaciaAtras = Math.min(30, serie.diasTranscurridos)
  const ticks = [...new Set([-diasHaciaAtras, 0, Math.round(periodo / 2), periodo])]
  const { tema, curva, marcadores } = serie
  const puntosPasados = puntosCurva(serie, 'past', diasHaciaAtras, periodo, margen, anchoGrafico, altoGrafico)
  const puntosProyectados = puntosCurva(serie, 'projection', diasHaciaAtras, periodo, margen, anchoGrafico, altoGrafico)

  return (
    <>
      <div className="chart-wrap" aria-label={`Retención estimada para ${tema.nombre}`}>
        <svg role="img" aria-label={`Curva de retención estimada de ${tema.nombre}`} viewBox={`0 0 ${ancho} ${alto}`}>
          {[0, 25, 50, 75, 100].map((valor) => {
            const y = margen + ((100 - valor) / 100) * altoGrafico
            return <g key={valor}><line x1={margen} x2={ancho - margen} y1={y} y2={y} className="chart-grid" /><text x={margen - 8} y={y + 3} textAnchor="end" className="chart-label">{valor}%</text></g>
          })}
          {ticks.map((dia) => {
            const x = posicionX(dia, diasHaciaAtras, periodo, margen, anchoGrafico)
            return <text key={dia} x={x} y={alto - 5} textAnchor="middle" className="chart-label">{etiquetaDia(dia)}</text>
          })}
          <line
            x1={posicionX(0, diasHaciaAtras, periodo, margen, anchoGrafico)}
            x2={posicionX(0, diasHaciaAtras, periodo, margen, anchoGrafico)}
            y1={margen}
            y2={alto - margen}
            className="today-line"
          />
          <text x={posicionX(0, diasHaciaAtras, periodo, margen, anchoGrafico) + 4} y={margen + 10} className="today-chart-label">Hoy</text>
          <polyline points={puntosPasados} className="chart-line"><title>Pasado estimado para {tema.nombre}</title></polyline>
          <polyline points={puntosProyectados} className="chart-line chart-projection-line"><title>Proyección para {tema.nombre}</title></polyline>
          {marcadores.map(({ repaso, estado, fecha }) => {
            if (repaso.cancelada) return null
            const base = tema.fechaUltimoRepaso || tema.fechaEstudio
            const dia = diasCalendarioEntre(base, fecha)
            const diaRelativo = dia - serie.diasTranscurridos
            if (diaRelativo < -diasHaciaAtras || diaRelativo > periodo) return null
            const x = posicionX(diaRelativo, diasHaciaAtras, periodo, margen, anchoGrafico)
            const punto = curva.puntos.find((item) => item.dia === dia)
            const y = repaso.completada
              ? margen
              : margen + (1 - (punto?.retencion ?? 1)) * altoGrafico
            return (
              <circle
                key={repaso.id}
                cx={x}
                cy={y}
                r={repaso.completada ? 5 : 4}
                className={`review-marker ${repaso.completada ? 'done' : 'planned'}`}
                tabIndex="0"
              >
                <title>{`${estado} · ${repaso.completada ? `marcada ${fechaLegible(repaso.fechaReal)}, programada ${fechaLegible(repaso.fechaProgramada)}` : `programada ${fechaLegible(repaso.fechaProgramada)}`}${repaso.respuesta ? ` · ${respuestaLabel(repaso.respuesta)}` : ''}`}</title>
              </circle>
            )
          })}
        </svg>
      </div>
      <div className="curve-details">
        <div><span>Fecha inicial</span><strong>{fechaLegible(tema.fechaEstudio)}</strong></div>
        <div><span>Próxima fecha</span><strong>{tema.fechaSiguiente ? fechaLegible(tema.fechaSiguiente) : 'Sin fecha'}</strong></div>
        <div><span>Retención estimada</span><strong>{Math.round(curva.retencionHoy * 100)}%</strong></div>
      </div>
    </>
  )
}
