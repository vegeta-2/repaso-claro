const API_URL = import.meta.env?.VITE_API_URL || 'http://localhost:8081'

async function pedir(ruta, opciones = {}) {
  let respuesta
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      headers: {
        ...(opciones.body ? { 'Content-Type': 'application/json' } : {}),
        ...opciones.headers,
      },
    })
  } catch (error) {
    throw new Error('No se pudo conectar. Comprueba que el backend esté iniciado.', { cause: error })
  }

  if (!respuesta.ok) {
    let mensaje = ''
    const texto = await respuesta.text()
    try {
      const contenido = JSON.parse(texto)
      mensaje = contenido.detail || contenido.message || contenido.error || ''
    } catch {
      const esTextoPlano = respuesta.headers.get('content-type')?.includes('text/plain')
      if (esTextoPlano && texto) mensaje = texto.slice(0, 300)
    }
    if (!mensaje || (respuesta.status === 403 && /^(forbidden|access denied)$/i.test(mensaje.trim()))) {
      mensaje = respuesta.status === 403
        ? 'El backend bloqueó esta acción. Reinícialo con la versión actualizada.'
        : 'La solicitud fue rechazada.'
    }
    mensaje = mensaje.replace(/\s*\(HTTP \d+\)\.?$/, '')
    throw new Error(`${mensaje} (HTTP ${respuesta.status})`)
  }
  if (respuesta.status === 204) return null
  return respuesta.json()
}

export const listarCursos = () => pedir('/api/cursos')
export const crearCurso = (curso) => pedir('/api/cursos', {
  method: 'POST',
  body: JSON.stringify(curso),
})
export const actualizarCurso = (id, curso) => pedir(`/api/cursos/${id}`, {
  method: 'PUT',
  body: JSON.stringify(curso),
})
export const eliminarCurso = (id) => pedir(`/api/cursos/${id}`, { method: 'DELETE' })
export const listarTemas = (cursoId) => pedir(
  cursoId == null ? '/api/temas' : `/api/temas?cursoId=${encodeURIComponent(cursoId)}`,
)
export const crearTema = (tema) => pedir('/api/temas', {
  method: 'POST',
  body: JSON.stringify(tema),
})
export const actualizarTema = (id, tema) => pedir(`/api/temas/${id}`, {
  method: 'PUT',
  body: JSON.stringify(tema),
})
export const eliminarTema = (id) => pedir(`/api/temas/${id}`, { method: 'DELETE' })
export const registrarRepaso = (id, respuesta, repasoId = null) => pedir(`/api/temas/${id}/repasos`, {
  method: 'POST',
  body: JSON.stringify({ respuesta, repasoId }),
})
export const actualizarEstadoRepaso = (id, completada, respuesta = null) => pedir(`/api/repasos/${id}/estado`, {
  method: 'PUT',
  body: JSON.stringify({ completada, respuesta }),
})
export const listarHistorialRepasos = (id) => pedir(`/api/temas/${id}/repasos`)
export const moverRepaso = (id, fechaProgramada) => pedir(`/api/repasos/${id}/fecha`, {
  method: 'PUT',
  body: JSON.stringify({ fechaProgramada }),
})
export const cancelarRepaso = (id) => pedir(`/api/repasos/${id}`, { method: 'DELETE' })
export const regenerarRepasos = (id, reemplazarPendientes = false) => pedir(
  `/api/temas/${id}/repasos/regenerar?reemplazarPendientes=${reemplazarPendientes}`,
  {
    method: 'POST',
  },
)
export const listarActividades = (fecha) => pedir(`/api/actividades?fecha=${fecha}`)
export const crearActividad = (actividad) => pedir('/api/actividades', {
  method: 'POST',
  body: JSON.stringify(actividad),
})
export const crearSerieActividad = (serie) => pedir('/api/actividades/series', {
  method: 'POST',
  body: JSON.stringify(serie),
})
export const obtenerSerieActividad = (id) => pedir(`/api/actividades/series/${id}`)
export const actualizarSerieActividad = (id, serie) => pedir(`/api/actividades/series/${id}`, {
  method: 'PUT',
  body: JSON.stringify(serie),
})
export const cancelarSerieActividad = (id) => pedir(`/api/actividades/series/${id}`, { method: 'DELETE' })
export const moverActividadAFecha = (id, fechaProgramada) => pedir(`/api/actividades/${id}/fecha`, {
  method: 'PUT',
  body: JSON.stringify({ fechaProgramada }),
})
export const organizarHorarios = (fecha, horarios) => pedir('/api/actividades/horarios', {
  method: 'PUT',
  body: JSON.stringify({ fecha, horarios }),
})
export const cambiarEstadoActividad = (id, completada) => pedir(`/api/actividades/${id}/estado`, {
  method: 'PUT',
  body: JSON.stringify({ completada }),
})
export const eliminarActividad = (id) => pedir(`/api/actividades/${id}`, { method: 'DELETE' })
export const reordenarActividades = (fecha, actividades) => pedir('/api/actividades/orden', {
  method: 'PUT',
  body: JSON.stringify({ fecha, actividades }),
})
