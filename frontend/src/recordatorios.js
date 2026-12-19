export const PREFERENCIAS_INICIALES = {
  activados: false,
  hora: '18:00',
  repasos: true,
  actividades: true,
  sonido: true,
}

export function fechaClave(fecha = new Date()) {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

export function leerPreferencias(storage) {
  try {
    const almacenamiento = storage ?? globalThis.localStorage
    const guardadas = JSON.parse(almacenamiento?.getItem('repasoclaro.recordatorios') || '{}')
    const horaValida = /^([01]\d|2[0-3]):[0-5]\d$/.test(guardadas.hora || '')
    return {
      activados: typeof guardadas.activados === 'boolean'
        ? guardadas.activados
        : PREFERENCIAS_INICIALES.activados,
      hora: horaValida
        ? guardadas.hora
        : PREFERENCIAS_INICIALES.hora,
      repasos: typeof guardadas.repasos === 'boolean'
        ? guardadas.repasos
        : PREFERENCIAS_INICIALES.repasos,
      actividades: typeof guardadas.actividades === 'boolean'
        ? guardadas.actividades
        : PREFERENCIAS_INICIALES.actividades,
      sonido: typeof guardadas.sonido === 'boolean'
        ? guardadas.sonido
        : PREFERENCIAS_INICIALES.sonido,
    }
  } catch {
    return { ...PREFERENCIAS_INICIALES }
  }
}

export function guardarPreferencias(preferencias, storage) {
  try {
    const almacenamiento = storage ?? globalThis.localStorage
    almacenamiento?.setItem('repasoclaro.recordatorios', JSON.stringify(preferencias))
    return true
  } catch {
    return false
  }
}

export function debeAvisar(ahora, horaPreferida, ultimoAviso) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(horaPreferida || '')) return false
  const horaActual = `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`
  return horaActual >= horaPreferida && ultimoAviso !== fechaClave(ahora)
}

export function crearMensajeRecordatorio({ repasos = [], actividades = [], preferencias }) {
  const repasosHoy = preferencias.repasos ? repasos.length : 0
  const actividadesHoy = preferencias.actividades
    ? actividades.filter((actividad) => !actividad.completada).length
    : 0
  const partes = []
  if (repasosHoy) partes.push(`${repasosHoy} ${repasosHoy === 1 ? 'repaso' : 'repasos'}`)
  if (actividadesHoy) {
    partes.push(`${actividadesHoy} ${actividadesHoy === 1 ? 'actividad' : 'actividades'}`)
  }
  if (!partes.length) return null
  return {
    titulo: 'Tu momento de estudio',
    texto: `Tienes ${partes.join(' y ')} para hoy. Entra a RepasoClaro cuando puedas.`,
  }
}

export function tareasParaVista(ruta, repasos, actividades) {
  if (ruta === '/planificacion') {
    return { repasos: [], actividades: actividades || [] }
  }
  if (ruta === '/cursos') {
    return { repasos: repasos || [], actividades: [] }
  }
  return { repasos: [], actividades: [] }
}
