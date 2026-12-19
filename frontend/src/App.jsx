import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import Agenda from './Agenda'
import CursosRepasos from './CursosRepasos'
import {
  listarActividades,
  listarTemas,
} from './repasosApi'
import {
  crearMensajeRecordatorio,
  debeAvisar,
  fechaClave,
  guardarPreferencias,
  leerPreferencias,
  tareasParaVista,
} from './recordatorios'
import {
  activarContextoSonido,
  crearContextoSonido,
  reproducirSonidoRecordatorio,
} from './sonidoRecordatorio'
import { guardarTema, leerTema } from './tema'

function App() {
  const ubicacion = useLocation()
  const [temasGlobales, setTemasGlobales] = useState([])
  const [actividadesHoy, setActividadesHoy] = useState([])
  const [fechaAgenda, setFechaAgenda] = useState(fechaClave())
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [recordatorioEnPantalla, setRecordatorioEnPantalla] = useState(null)
  const [preferencias, setPreferencias] = useState(() => leerPreferencias())
  const [tema, setTema] = useState(() => leerTema())
  const contextoSonido = useRef(null)

  useEffect(() => {
    document.documentElement.dataset.theme = tema
  }, [tema])

  useEffect(() => {
    let vigente = true
    Promise.all([listarTemas(), listarActividades(fechaClave())])
      .then(([temas, actividades]) => {
        if (!vigente) return
        setTemasGlobales(temas)
        setActividadesHoy(actividades)
      })
      .catch((fallo) => {
        if (vigente) setError(fallo.message)
      })
    return () => {
      vigente = false
    }
  }, [])

  const recibirActividades = useCallback((fecha, lista) => {
    if (fecha === fechaClave()) setActividadesHoy(lista)
  }, [])

  function cambiarPreferencias(cambios) {
    const siguientes = { ...preferencias, ...cambios }
    const guardadas = guardarPreferencias(siguientes)
    setPreferencias(siguientes)
    if (!guardadas) setAviso('El navegador no pudo guardar estas preferencias en este equipo.')
  }

  function alternarTema() {
    const siguiente = tema === 'oscuro' ? 'claro' : 'oscuro'
    setTema(siguiente)
    if (!guardarTema(siguiente)) {
      setAviso('No se pudo guardar el tema en este equipo; el cambio se mantiene mientras uses esta página.')
    }
  }

  function obtenerContextoSonido() {
    if (!contextoSonido.current) contextoSonido.current = crearContextoSonido(window)
    return contextoSonido.current
  }

  async function probarSonido() {
    const contexto = obtenerContextoSonido()
    if (!await activarContextoSonido(contexto) || !reproducirSonidoRecordatorio(contexto)) {
      setAviso('No se pudo reproducir el sonido. Revisa el volumen y los ajustes de sonido del teléfono.')
      return
    }
    setAviso('Sonido de prueba. Si no lo oyes, revisa el volumen y el modo silencio del teléfono.')
  }

  async function cambiarSonido(activado) {
    if (activado && !await activarContextoSonido(obtenerContextoSonido())) {
      setAviso('Este navegador no pudo activar el sonido. Prueba el botón de sonido o revisa los ajustes del teléfono.')
      return
    }
    cambiarPreferencias({ sonido: activado })
  }

  async function activarRecordatorios() {
    if (preferencias.sonido) {
      await activarContextoSonido(obtenerContextoSonido())
    }
    let permiso = 'unsupported'
    if (typeof Notification !== 'undefined' && window.isSecureContext) {
      try {
        permiso = Notification.permission === 'default'
          ? await Notification.requestPermission()
          : Notification.permission
      } catch {
        permiso = 'denied'
      }
    }
    cambiarPreferencias({ activados: true })
    if (permiso === 'granted') {
      setAviso('Avisos activados. Se mostrarán mientras RepasoClaro esté abierto.')
    } else if (permiso === 'denied') {
      setAviso('El navegador bloqueó los avisos del sistema. Verás recordatorios dentro de la página.')
    } else {
      setAviso('Este navegador no ofrece avisos del sistema. Los recordatorios aparecen dentro de la página.')
    }
  }

  const enviarAvisoDelSistema = useCallback(async (mensaje) => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    if ('serviceWorker' in navigator) {
      try {
        await navigator.serviceWorker.register('/sw.js')
        const registro = await navigator.serviceWorker.ready
        await registro.showNotification(mensaje.titulo, { body: mensaje.texto })
        return
      } catch (fallo) {
        console.warn('No se pudo usar el aviso persistente del navegador.', fallo)
      }
    }
    try {
      new Notification(mensaje.titulo, { body: mensaje.texto })
    } catch (fallo) {
      console.warn('No se pudo mostrar el aviso del sistema.', fallo)
      setAviso('No se pudo mostrar el aviso del sistema.')
    }
  }, [])

  useEffect(() => {
    if (!preferencias.activados) return undefined
    function revisarHora() {
      const ahora = new Date()
      const hoy = fechaClave(ahora)
      let ultimo
      try {
        ultimo = window.localStorage.getItem('repasoclaro.ultimo-aviso')
      } catch {
        ultimo = null
      }
      if (!debeAvisar(ahora, preferencias.hora, ultimo)) return
      const mensaje = crearMensajeRecordatorio({
        ...tareasParaVista(
          ubicacion.pathname,
          temasGlobales.filter((tema) => tema.fechaSiguiente && tema.fechaSiguiente <= `${hoy}T23:59:59`),
          actividadesHoy,
        ),
        preferencias: ubicacion.pathname === '/planificacion'
          ? { repasos: false, actividades: preferencias.actividades }
          : { repasos: preferencias.repasos, actividades: false },
      })
      if (!mensaje) return
      setRecordatorioEnPantalla(mensaje)
      if (preferencias.sonido && !reproducirSonidoRecordatorio(contextoSonido.current)) {
        setAviso('El recordatorio llegó, pero el teléfono bloqueó el sonido. Pulsa “Probar sonido” y revisa el volumen.')
      }
      try {
        window.localStorage.setItem('repasoclaro.ultimo-aviso', hoy)
      } catch {
        // La sesión actual conserva el recordatorio.
      }
      void enviarAvisoDelSistema(mensaje)
    }
    revisarHora()
    const temporizador = window.setInterval(revisarHora, 30_000)
    return () => window.clearInterval(temporizador)
  }, [preferencias, temasGlobales, actividadesHoy, enviarAvisoDelSistema, ubicacion.pathname])

  return (
    <main className="app-shell">
      <header className="topbar">
        <NavLink className="brand" to="/cursos" aria-label="RepasoClaro">
          <span className="brand-mark">R</span>
          <span>Repaso<em>Claro</em></span>
        </NavLink>
        <nav className="main-nav" aria-label="Navegación principal">
          <NavLink to="/planificacion" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            Planificación diaria
          </NavLink>
          <NavLink to="/cursos" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            Cursos y repasos
          </NavLink>
        </nav>
        <div className="header-tools">
          <span className="local-label"><span /> Guardado en tu equipo</span>
          <button
            aria-label={tema === 'oscuro' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-pressed={tema === 'oscuro'}
            className="theme-toggle"
            onClick={alternarTema}
            title={tema === 'oscuro' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            type="button"
          >
            <span aria-hidden="true">{tema === 'oscuro' ? '☀' : '☾'}</span>
            <span className="theme-toggle-label">{tema === 'oscuro' ? 'Modo claro' : 'Modo oscuro'}</span>
          </button>
        </div>
      </header>

      <div className="holiday-banner">
        <span aria-hidden="true">🎅</span>
        <span className="holiday-banner-text">❄ ¡Felices fiestas! Un repaso a la vez. ❄</span>
        <span className="holiday-figures" aria-hidden="true">🦌 🧝 ⛄</span>
      </div>

      {error && <div className="notice error-notice" role="alert">{error}</div>}
      {aviso && <div className="notice success-notice" role="status">{aviso}</div>}
      {recordatorioEnPantalla && (
        <div className="daily-reminder" role="status">
          <span className="reminder-bell">◷</span>
          <div><strong>{recordatorioEnPantalla.titulo}</strong><p>{recordatorioEnPantalla.texto}</p></div>
          <button aria-label="Cerrar recordatorio" onClick={() => setRecordatorioEnPantalla(null)} type="button">×</button>
        </div>
      )}

      <Routes>
        <Route path="/" element={<Navigate to="/cursos" replace />} />
        <Route
          path="/planificacion"
          element={
            <section className="page-view">
              <section className="welcome daily-welcome">
                <div>
                  <p className="eyebrow">PLANIFICACIÓN DIARIA</p>
                  <h1>Organiza lo que quieres<br /><span>hacer hoy.</span></h1>
                  <p className="welcome-copy">Esta página solo contiene tus actividades y su estado.</p>
                </div>
              </section>
              <div className="daily-layout">
                <Agenda key={fechaAgenda} fecha={fechaAgenda} onFechaChange={setFechaAgenda} onActividadesChange={recibirActividades} />
                <aside className="panel reminder-panel daily-reminders">
                  <div className="panel-heading"><div><p className="eyebrow">RECORDATORIOS</p><h2>Actividades</h2></div><span className="add-icon">◷</span></div>
                  <label className="reminder-time-label">Avisar a esta hora
                    <input onChange={(evento) => cambiarPreferencias({ hora: evento.target.value })} type="time" value={preferencias.hora} />
                  </label>
                  <label className="preference-check">
                    <input checked={preferencias.sonido} onChange={(evento) => void cambiarSonido(evento.target.checked)} type="checkbox" />
                    Sonar cuando llegue el recordatorio
                  </label>
                  <button className="button button-outline reminder-test" disabled={!preferencias.sonido} onClick={() => void probarSonido()} type="button">
                    Probar sonido
                  </button>
                  <button className={`button ${preferencias.activados ? 'button-outline' : 'button-primary'} reminder-toggle`} onClick={() => preferencias.activados ? cambiarPreferencias({ activados: false, repasos: false }) : activarRecordatorios()} type="button">
                    {preferencias.activados ? 'Pausar recordatorios' : 'Activar recordatorios'}
                  </button>
                  <p className="reminder-help">Pulsa “Probar sonido” una vez en este teléfono. Los avisos y el sonido automático funcionan mientras esta página esté abierta; el volumen y el modo silencio dependen del teléfono.</p>
                </aside>
              </div>
            </section>
          }
        />
        <Route path="/cursos" element={<CursosRepasos />} />
        <Route path="*" element={<Navigate to="/cursos" replace />} />
      </Routes>
      <footer className="footer-note">RepasoClaro · Las fechas y curvas son guías ajustables.</footer>
    </main>
  )
}

export default App
