import { estadoRepaso } from './repasoTimeline.js'

export function resumirCurso(temas = [], historialPorTema = {}, ahora = new Date()) {
  const repasos = Object.values(historialPorTema).flat()
  const completados = repasos.filter((repaso) => repaso.completada)
  const pendientes = repasos.filter((repaso) => !repaso.completada && !repaso.cancelada)
  const vencidos = pendientes.filter((repaso) => estadoRepaso(repaso, ahora) === 'Vencida')
  const total = completados.length + pendientes.length
  return {
    temasEstudiados: temas.length,
    completados: completados.length,
    pendientes: pendientes.length,
    vencidos: vencidos.length,
    completitud: total ? Math.round((completados.length / total) * 100) : 0,
  }
}

export function calcularRachaEstudio(fechas, ahora = new Date()) {
  const dias = new Set((fechas || []).filter(Boolean))
  if (dias.size === 0) return 0
  const fechaSinHora = (fecha) => {
    const ano = fecha.getFullYear()
    const mes = String(fecha.getMonth() + 1).padStart(2, '0')
    const dia = String(fecha.getDate()).padStart(2, '0')
    return `${ano}-${mes}-${dia}`
  }
  let cursor = new Date(ahora)
  let racha = 0
  for (let i = 0; i < 366; i++) {
    const clave = fechaSinHora(cursor)
    if (dias.has(clave)) {
      racha++
    } else if (racha === 0) {
      cursor.setDate(cursor.getDate() - 1)
      if (!dias.has(fechaSinHora(cursor))) break
    } else {
      break
    }
    cursor.setDate(cursor.getDate() - 1)
  }
  return racha
}
