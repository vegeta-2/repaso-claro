import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  actualizarSerieActividad,
  cancelarSerieActividad,
  cambiarEstadoActividad,
  crearActividad,
  crearSerieActividad,
  eliminarActividad,
  listarActividades,
  organizarHorarios,
  moverActividadAFecha,
  obtenerSerieActividad,
  reordenarActividades,
} from './repasosApi'
import { fechaClave } from './recordatorios'
import { moverActividad as moverEnLista } from './ordenActividades'
import {
  calcularHorariosSinCruces,
  calcularProgreso,
  encontrarCruces,
  encontrarSiguienteHorarioLibre,
} from './progresoDia'
import { mensajeErrorVoz, obtenerReconocimientoVoz, textoReconocido } from './vozActividad'

const DIAS_SEMANA = [
  { numero: 1, nombre: 'Lun' },
  { numero: 2, nombre: 'Mar' },
  { numero: 3, nombre: 'Mié' },
  { numero: 4, nombre: 'Jue' },
  { numero: 5, nombre: 'Vie' },
  { numero: 6, nombre: 'Sáb' },
  { numero: 7, nombre: 'Dom' },
]

function cambiarDia(fecha, dias) {
  const dia = new Date(`${fecha}T12:00:00`)
  dia.setDate(dia.getDate() + dias)
  return `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, '0')}-${String(dia.getDate()).padStart(2, '0')}`
}

function fechaLegible(fecha) {
  return new Date(`${fecha}T00:00:00`).toLocaleDateString('es', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

function fechaTrasDias(fecha, dias) {
  return cambiarDia(fecha, dias)
}

const prioridadNombre = { ALTA: 'Alta', MEDIA: 'Media', BAJA: 'Baja' }

export default function Agenda({
  fecha,
  onFechaChange,
  onActividadesChange,
}) {
  const [actividades, setActividades] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [mostrarFormulario, setMostrarFormulario] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [ordenGuardando, setOrdenGuardando] = useState(false)
  const [arrastrandoId, setArrastrandoId] = useState(null)
  const [arrastrandoConDedoId, setArrastrandoConDedoId] = useState(null)
  const [nuevoNombre, setNuevoNombre] = useState('')
  const [nuevoDetalle, setNuevoDetalle] = useState('')
  const [horaInicio, setHoraInicio] = useState('09:00')
  const [duracionMinutos, setDuracionMinutos] = useState('60')
  const [prioridad, setPrioridad] = useState('MEDIA')
  const [frecuencia, setFrecuencia] = useState('NINGUNA')
  const [fechaInicio, setFechaInicio] = useState(fecha)
  const [fechaFin, setFechaFin] = useState(fechaTrasDias(fecha, 14))
  const [diasSemana, setDiasSemana] = useState([])
  const [serieEditandoId, setSerieEditandoId] = useState(null)
  const [fechasMover, setFechasMover] = useState({})
  const [dictandoCampo, setDictandoCampo] = useState(null)
  const [estadoDictado, setEstadoDictado] = useState('')
  const reconocimientoRef = useRef(null)
  const estadoDictadoRef = useRef('')

  const cargarActividades = useCallback(() => listarActividades(fecha), [fecha])

  useEffect(() => {
    let vigente = true
    cargarActividades()
      .then((lista) => {
        if (!vigente) return
        setActividades(lista)
        onActividadesChange(fecha, lista)
        setError('')
      })
      .catch((fallo) => {
        if (vigente) setError(fallo.message)
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })
    return () => {
      vigente = false
    }
  }, [cargarActividades, fecha, onActividadesChange])

  useEffect(() => () => reconocimientoRef.current?.abort(), [])

  async function actualizarLista() {
    const lista = await cargarActividades()
    setActividades(lista)
    onActividadesChange(fecha, lista)
    setError('')
  }

  function cambiarFechaAgenda(nuevaFecha) {
    setCargando(true)
    if (serieEditandoId === null) {
      setFechaInicio(nuevaFecha)
      setFechaFin(fechaTrasDias(nuevaFecha, 14))
    }
    onFechaChange(nuevaFecha)
  }

  function limpiarFormulario() {
    setNuevoNombre('')
    setNuevoDetalle('')
    setHoraInicio('09:00')
    setDuracionMinutos('60')
    setPrioridad('MEDIA')
    setFrecuencia('NINGUNA')
    setFechaInicio(fecha)
    setFechaFin(fechaTrasDias(fecha, 14))
    setDiasSemana([])
    setSerieEditandoId(null)
    setEstadoDictado('')
  }

  function cambiarEstadoDictado(mensaje) {
    estadoDictadoRef.current = mensaje
    setEstadoDictado(mensaje)
  }

  function detenerDictado() {
    reconocimientoRef.current?.abort()
    reconocimientoRef.current = null
    setDictandoCampo(null)
  }

  function dictarCampo(campo) {
    const Reconocimiento = obtenerReconocimientoVoz(window)
    if (!Reconocimiento) {
      cambiarEstadoDictado('Este navegador no admite dictado por voz. Puedes escribir el texto manualmente.')
      return
    }

    let reconocimiento
    try {
      reconocimiento = new Reconocimiento()
    } catch {
      cambiarEstadoDictado(mensajeErrorVoz())
      return
    }

    reconocimiento.lang = 'es-ES'
    reconocimiento.continuous = false
    reconocimiento.interimResults = false
    reconocimientoRef.current = reconocimiento
    setDictandoCampo(campo)
    cambiarEstadoDictado('Escuchando…')

    reconocimiento.onstart = () => cambiarEstadoDictado('Escuchando…')
    reconocimiento.onresult = (evento) => {
      const texto = textoReconocido(evento)
      if (!texto) {
        cambiarEstadoDictado('No entendí el dictado. Intenta de nuevo o escribe el texto.')
        return
      }
      if (campo === 'nombre') setNuevoNombre(texto)
      else setNuevoDetalle(texto)
      cambiarEstadoDictado('Texto añadido al formulario. Revísalo y guárdalo cuando esté listo.')
    }
    reconocimiento.onerror = (evento) => {
      cambiarEstadoDictado(mensajeErrorVoz(evento.error))
      reconocimientoRef.current = null
      setDictandoCampo(null)
    }
    reconocimiento.onend = () => {
      if (reconocimientoRef.current !== reconocimiento) return
      reconocimientoRef.current = null
      setDictandoCampo(null)
      if (estadoDictadoRef.current === 'Escuchando…') {
        cambiarEstadoDictado('No escuché nada. Intenta de nuevo o escribe el texto.')
      }
    }

    try {
      reconocimiento.start()
    } catch {
      reconocimientoRef.current = null
      setDictandoCampo(null)
      cambiarEstadoDictado(mensajeErrorVoz())
    }
  }

  async function guardarActividad(evento) {
    evento.preventDefault()
    setGuardando(true)
    setError('')
    setAviso('')
    try {
      const horarioDisponible = serieEditandoId === null
        ? encontrarSiguienteHorarioLibre(actividades, horaInicio, Number(duracionMinutos))
        : horaInicio
      if (!horarioDisponible) {
        throw new Error('No queda un horario libre para esa duración. Elige otra hora o reduce la duración.')
      }

      const datosBase = {
        nombre: nuevoNombre,
        detalle: nuevoDetalle,
        horaInicio: horarioDisponible,
        duracionMinutos: Number(duracionMinutos),
        prioridad,
      }

      if (serieEditandoId !== null) {
        const serie = await actualizarSerieActividad(serieEditandoId, {
          ...datosBase,
          fechaInicio,
          fechaFin,
          frecuencia,
          diasSemana: frecuencia === 'SEMANAL' ? diasSemana : [],
        })
        const horaGuardada = serie.horaInicio?.slice(0, 5) || horarioDisponible
        setAviso(horaGuardada === horaInicio
          ? 'Se actualizaron las actividades pendientes de esta repetición.'
          : `La hora estaba ocupada. La repetición se ajustó a las ${horaGuardada}.`)
      } else if (frecuencia !== 'NINGUNA') {
        const serie = await crearSerieActividad({
          ...datosBase,
          fechaInicio: fecha,
          fechaFin,
          frecuencia,
          diasSemana: frecuencia === 'SEMANAL' ? diasSemana : [],
        })
        const horaGuardada = serie.horaInicio?.slice(0, 5) || horarioDisponible
        setAviso(horaGuardada === horaInicio
          ? 'Se creó la repetición y se agregaron sus actividades.'
          : `La hora estaba ocupada. La repetición empieza a las ${horaGuardada}.`)
      } else {
        const actividad = await crearActividad({
          ...datosBase,
          fechaProgramada: fecha,
        })
        const horaGuardada = actividad.horaInicio?.slice(0, 5) || horarioDisponible
        setAviso(horaGuardada === horaInicio
          ? 'Actividad agregada a este día.'
          : `La hora estaba ocupada. La actividad se programó a las ${horaGuardada}.`)
      }
      limpiarFormulario()
      setMostrarFormulario(false)
      await actualizarLista()
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setGuardando(false)
    }
  }

  async function ajustarHorarios() {
    const horarios = calcularHorariosSinCruces(actividades)
    if (!horarios) {
      setError('No caben todas las actividades pendientes antes de medianoche.')
      return
    }

    setGuardando(true)
    setError('')
    setAviso('')
    try {
      await organizarHorarios(fecha, horarios)
      setAviso('Ajusté las horas para que las actividades no se crucen.')
      await actualizarLista()
    } catch (fallo) {
      setError(fallo.message)
    } finally {
      setGuardando(false)
    }
  }

  async function editarSerie(id) {
    setError('')
    try {
      const serie = await obtenerSerieActividad(id)
      setNuevoNombre(serie.nombre)
      setNuevoDetalle(serie.detalle || '')
      setHoraInicio(serie.horaInicio.slice(0, 5))
      setDuracionMinutos(String(serie.duracionMinutos))
      setPrioridad(serie.prioridad)
      setFrecuencia(serie.frecuencia)
      setFechaInicio(serie.fechaInicio)
      setFechaFin(serie.fechaFin)
      setDiasSemana(serie.diasSemana)
      setSerieEditandoId(id)
      setMostrarFormulario(true)
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  async function cancelarSerie(id) {
    setError('')
    try {
      await cancelarSerieActividad(id)
      await actualizarLista()
      setAviso('Se canceló la repetición. Las actividades ya completadas se conservaron.')
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  async function cambiarEstado(actividad) {
    setError('')
    try {
      await cambiarEstadoActividad(actividad.id, !actividad.completada)
      await actualizarLista()
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  async function borrarActividad(id) {
    setError('')
    try {
      await eliminarActividad(id)
      await actualizarLista()
      setAviso('Actividad eliminada.')
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  async function moverFecha(actividad, nuevaFecha) {
    if (!nuevaFecha || actividad.completada || nuevaFecha === actividad.fechaProgramada) return
    setError('')
    try {
      await moverActividadAFecha(actividad.id, nuevaFecha)
      await actualizarLista()
      setAviso(`Actividad movida al ${fechaLegible(nuevaFecha)}.`)
    } catch (fallo) {
      setError(fallo.message)
    }
  }

  const moverActividad = useCallback(async (idOrigen, idDestino) => {
    if (ordenGuardando || idOrigen === idDestino) return
    const ordenNuevo = moverEnLista(actividades, idOrigen, idDestino)
    if (ordenNuevo === actividades) return

    setActividades(ordenNuevo)
    setOrdenGuardando(true)
    setError('')
    try {
      const guardadas = await reordenarActividades(fecha, ordenNuevo.map((actividad) => actividad.id))
      setActividades(guardadas)
      onActividadesChange(fecha, guardadas)
      setAviso('Orden de actividades guardado.')
    } catch (fallo) {
      try {
        const anterior = await cargarActividades()
        setActividades(anterior)
        onActividadesChange(fecha, anterior)
        setError(fallo.message)
      } catch (recarga) {
        setError(`${fallo.message} No se pudo recuperar el orden anterior: ${recarga.message}`)
      }
    } finally {
      setOrdenGuardando(false)
      setArrastrandoId(null)
      setArrastrandoConDedoId(null)
    }
  }, [actividades, cargarActividades, fecha, onActividadesChange, ordenGuardando])

  useEffect(() => {
    if (arrastrandoConDedoId === null) return undefined

    function terminarArrastre(evento) {
      const fila = document.elementFromPoint(evento.clientX, evento.clientY)
        ?.closest('[data-activity-id]')
      const idDestino = fila ? Number(fila.getAttribute('data-activity-id')) : null
      if (idDestino !== null) void moverActividad(arrastrandoConDedoId, idDestino)
      else setArrastrandoConDedoId(null)
    }
    function cancelarArrastre() {
      setArrastrandoConDedoId(null)
    }

    window.addEventListener('pointerup', terminarArrastre)
    window.addEventListener('pointercancel', cancelarArrastre)
    return () => {
      window.removeEventListener('pointerup', terminarArrastre)
      window.removeEventListener('pointercancel', cancelarArrastre)
    }
  }, [arrastrandoConDedoId, moverActividad])

  const progreso = useMemo(() => calcularProgreso(actividades), [actividades])
  const cruces = useMemo(() => encontrarCruces(actividades), [actividades])
  const hoy = fecha === fechaClave()

  return (
    <section className="panel agenda-panel">
      <div className="panel-heading agenda-heading">
        <div>
          <p className="eyebrow">PLANIFICA TU DÍA</p>
          <h2>Agenda de estudio</h2>
        </div>
        <button
          className="button button-outline"
          disabled={cargando || guardando}
          onClick={() => {
            if (mostrarFormulario) {
              detenerDictado()
              limpiarFormulario()
            } else {
              const horaSugerida = encontrarSiguienteHorarioLibre(actividades, '09:00', Number(duracionMinutos))
              if (horaSugerida) setHoraInicio(horaSugerida)
            }
            setMostrarFormulario(!mostrarFormulario)
          }}
          type="button"
        >{mostrarFormulario ? 'Cerrar' : '+ Agregar actividad'}</button>
      </div>

      <div className="agenda-date-bar">
        <button
          aria-label="Ver día anterior"
          className="date-arrow"
          onClick={() => cambiarFechaAgenda(cambiarDia(fecha, -1))}
          type="button"
        >‹</button>
        <label className="agenda-date-label">
          <span>{hoy ? 'Hoy' : fechaLegible(fecha)}</span>
          <input
            aria-label="Elegir día de la agenda"
            onChange={(evento) => cambiarFechaAgenda(evento.target.value)}
            type="date"
            value={fecha}
          />
        </label>
        <button
          aria-label="Ver día siguiente"
          className="date-arrow"
          onClick={() => cambiarFechaAgenda(cambiarDia(fecha, 1))}
          type="button"
        >›</button>
        {!hoy && <button className="today-link" onClick={() => cambiarFechaAgenda(fechaClave())} type="button">Volver a hoy</button>}
      </div>

      {error && <p className="agenda-error" role="alert">{error}</p>}
      {aviso && <p className="agenda-success" role="status">{aviso}</p>}

      {mostrarFormulario && (
        <form className="activity-form" onSubmit={guardarActividad}>
          <h3>{serieEditandoId ? 'Editar repetición' : 'Nueva actividad'}</h3>
          <div className="activity-voice-field">
            <label>
              ¿Qué vas a estudiar?
              <input
                maxLength="160"
                onChange={(evento) => setNuevoNombre(evento.target.value)}
                placeholder="Ej. Resolver 5 ejercicios de álgebra"
                required
                value={nuevoNombre}
              />
            </label>
            <button
              aria-pressed={dictandoCampo === 'nombre'}
              className="small-action voice-button"
              disabled={guardando || dictandoCampo !== null}
              onClick={() => dictarCampo('nombre')}
              type="button"
            >{dictandoCampo === 'nombre' ? 'Escuchando…' : '🎙 Dictar nombre'}</button>
          </div>
          <div className="activity-voice-field">
            <label>
              Nota <span>(opcional)</span>
              <input
                maxLength="1000"
                onChange={(evento) => setNuevoDetalle(evento.target.value)}
                placeholder="Capítulo, páginas o material que necesitas"
                value={nuevoDetalle}
              />
            </label>
            <button
              aria-pressed={dictandoCampo === 'detalle'}
              className="small-action voice-button"
              disabled={guardando || dictandoCampo !== null}
              onClick={() => dictarCampo('detalle')}
              type="button"
            >{dictandoCampo === 'detalle' ? 'Escuchando…' : '🎙 Dictar nota'}</button>
          </div>
          <p className="voice-help">El reconocimiento depende del navegador y puede necesitar conexión a internet. Esta app no guarda audio. Revisa el texto antes de guardarlo.</p>
          {estadoDictado && <p className="voice-status" role="status">{estadoDictado}</p>}
          <div className="activity-fields">
            <label>
              Hora
              <input onChange={(evento) => setHoraInicio(evento.target.value)} required type="time" value={horaInicio} />
            </label>
            <label>
              Duración (minutos)
              <input
                max="1440"
                min="5"
                onChange={(evento) => setDuracionMinutos(evento.target.value)}
                required
                type="number"
                value={duracionMinutos}
              />
            </label>
            <label>
              Prioridad
              <select onChange={(evento) => setPrioridad(evento.target.value)} value={prioridad}>
                <option value="ALTA">Alta</option>
                <option value="MEDIA">Media</option>
                <option value="BAJA">Baja</option>
              </select>
            </label>
          </div>
          {serieEditandoId === null && (
            <p className="activity-time-help">La app propone la primera hora libre. Si eliges una hora ocupada, moverá la actividad al siguiente espacio libre.</p>
          )}
          <label>
            Repetición
            <select
              disabled={serieEditandoId !== null}
              onChange={(evento) => setFrecuencia(evento.target.value)}
              value={frecuencia}
            >
              {!serieEditandoId && <option value="NINGUNA">No repetir</option>}
              <option value="DIARIA">Todos los días</option>
              <option value="SEMANAL">Cada semana</option>
            </select>
          </label>
          {frecuencia !== 'NINGUNA' && (
            <>
              {serieEditandoId && (
                <label>
                  Repetir desde
                  <input
                    max={fechaFin}
                    onChange={(evento) => setFechaInicio(evento.target.value)}
                    required
                    type="date"
                    value={fechaInicio}
                  />
                </label>
              )}
              <label>
                Repetir hasta
                <input
                  min={serieEditandoId ? fechaInicio : fecha}
                  onChange={(evento) => setFechaFin(evento.target.value)}
                  required
                  type="date"
                  value={fechaFin}
                />
              </label>
              {frecuencia === 'SEMANAL' && (
                <fieldset className="weekday-picker">
                  <legend>Días de la semana</legend>
                  {DIAS_SEMANA.map((dia) => (
                    <label key={dia.numero}>
                      <input
                        checked={diasSemana.includes(dia.numero)}
                        onChange={(evento) => setDiasSemana((anteriores) => (
                          evento.target.checked
                            ? [...anteriores, dia.numero].sort()
                            : anteriores.filter((seleccionado) => seleccionado !== dia.numero)
                        ))}
                        type="checkbox"
                      />
                      {dia.nombre}
                    </label>
                  ))}
                </fieldset>
              )}
            </>
          )}
          {frecuencia === 'SEMANAL' && diasSemana.length === 0 && (
            <p className="agenda-warning">Selecciona al menos un día para la repetición semanal.</p>
          )}
          <button
            className="button button-primary"
            disabled={guardando || dictandoCampo !== null || (frecuencia === 'SEMANAL' && diasSemana.length === 0)}
            type="submit"
          >
            {guardando ? 'Guardando…' : serieEditandoId ? 'Guardar cambios' : `Agregar para ${fechaLegible(fecha)}`}
          </button>
          {serieEditandoId && (
            <button
              className="button button-outline"
              onClick={() => {
                detenerDictado()
                limpiarFormulario()
                setMostrarFormulario(false)
              }}
              type="button"
            >Dejar de editar</button>
          )}
        </form>
      )}

      <div className="agenda-progress" aria-label={`${progreso.completadas} de ${progreso.total} actividades completadas`}>
        <div className="agenda-block-heading">
          <h3>Progreso del día</h3>
          <span>{progreso.completadas} completadas · {progreso.pendientes} pendientes</span>
        </div>
        <div
          aria-valuemax="100"
          aria-valuemin="0"
          aria-valuenow={progreso.porcentaje}
          className="progress-track"
          role="progressbar"
        ><span style={{ width: `${progreso.porcentaje}%` }} /></div>
      </div>

      <div className="agenda-block activity-block">
        <div className="agenda-block-heading">
          <h3>Actividades</h3>
          <span>{progreso.total} en total</span>
        </div>
        {cruces.length > 0 && (
          <div className="agenda-warning" role="status">
            <strong>Hay horarios que se cruzan:</strong>
            {cruces.map(([primera, segunda]) => (
              <span key={`${primera.id}-${segunda.id}`}>
                {primera.nombre} y {segunda.nombre}
              </span>
            ))}
            <button className="button button-outline" disabled={guardando} onClick={() => void ajustarHorarios()} type="button">
              Ajustar horarios
            </button>
          </div>
        )}
        {cargando ? <p className="agenda-empty">Cargando actividades…</p> : actividades.length === 0 ? (
          <p className="agenda-empty">Aún no agregas actividades para este día. Usa “Agregar actividad” para planificar.</p>
        ) : (
          <ul aria-label="Actividades para este día. Usa el control de arrastre o los botones para cambiar el orden." className="agenda-list">
            {actividades.map((actividad) => (
              <li
                className={`activity-item ${actividad.completada ? 'completed' : ''} ${arrastrandoId === actividad.id || arrastrandoConDedoId === actividad.id ? 'dragging' : ''}`}
                data-activity-id={actividad.id}
                key={actividad.id}
                onDragOver={(evento) => evento.preventDefault()}
                onDrop={(evento) => {
                  evento.preventDefault()
                  const idOrigen = Number(evento.dataTransfer.getData('text/plain'))
                  void moverActividad(idOrigen, actividad.id)
                }}
              >
                <button
                  aria-label={`Arrastrar ${actividad.nombre} para cambiar su orden`}
                  className="drag-handle"
                  disabled={ordenGuardando}
                  draggable
                  onDragStart={(evento) => {
                    evento.dataTransfer.setData('text/plain', String(actividad.id))
                    evento.dataTransfer.effectAllowed = 'move'
                    setArrastrandoId(actividad.id)
                  }}
                  onDragEnd={() => setArrastrandoId(null)}
                  onPointerDown={(evento) => {
                    if (evento.pointerType === 'touch') setArrastrandoConDedoId(actividad.id)
                  }}
                  onPointerUp={(evento) => {
                    if (evento.pointerType === 'touch') evento.preventDefault()
                  }}
                  type="button"
                  title="Arrastra para cambiar el orden"
                >⠿</button>
                <div className="activity-reorder-buttons">
                  <button
                    aria-label={`Mover ${actividad.nombre} hacia arriba`}
                    disabled={ordenGuardando || actividades[0]?.id === actividad.id}
                    onClick={() => void moverActividad(actividad.id, actividades[actividades.findIndex((item) => item.id === actividad.id) - 1]?.id)}
                    type="button"
                  >↑</button>
                  <button
                    aria-label={`Mover ${actividad.nombre} hacia abajo`}
                    disabled={ordenGuardando || actividades[actividades.length - 1]?.id === actividad.id}
                    onClick={() => void moverActividad(actividad.id, actividades[actividades.findIndex((item) => item.id === actividad.id) + 1]?.id)}
                    type="button"
                  >↓</button>
                </div>
                <button
                  aria-label={actividad.completada ? `Reabrir ${actividad.nombre}` : `Completar ${actividad.nombre}`}
                  className="activity-check"
                  onClick={() => cambiarEstado(actividad)}
                  type="button"
                >{actividad.completada ? '✓' : ''}</button>
                <div className="agenda-item-copy">
                  <strong>{actividad.nombre}</strong>
                  {actividad.detalle && <span>{actividad.detalle}</span>}
                  <span>{actividad.horaInicio.slice(0, 5)} · {actividad.duracionMinutos} min · Prioridad {prioridadNombre[actividad.prioridad]}</span>
                  {actividad.serieId && <span className="recurrence-tag">Actividad repetida</span>}
                </div>
                {!actividad.completada && (
                  <div className="activity-actions">
                    <label>
                      Mover a
                      <input
                        aria-label={`Elegir nueva fecha para ${actividad.nombre}`}
                        onChange={(evento) => setFechasMover((actuales) => ({ ...actuales, [actividad.id]: evento.target.value }))}
                        type="date"
                        value={fechasMover[actividad.id] || actividad.fechaProgramada}
                      />
                    </label>
                    <button className="small-action" onClick={() => void moverFecha(actividad, fechasMover[actividad.id])} type="button">Mover</button>
                    <button className="small-action" onClick={() => void moverFecha(actividad, cambiarDia(actividad.fechaProgramada, 1))} type="button">Mañana</button>
                    {actividad.serieId && (
                      <>
                        <button className="small-action" onClick={() => void editarSerie(actividad.serieId)} type="button">Editar repetición</button>
                        <button className="small-action" onClick={() => void cancelarSerie(actividad.serieId)} type="button">Cancelar repetición</button>
                      </>
                    )}
                  </div>
                )}
                {!actividad.serieId && (
                  <button
                    aria-label={`Eliminar ${actividad.nombre}`}
                    className="delete-activity"
                    onClick={() => borrarActividad(actividad.id)}
                    type="button"
                  >×</button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
