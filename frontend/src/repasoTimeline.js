function claveLocal(fecha) {
  const ano = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${ano}-${mes}-${dia}`
}

export function estadoRepaso(repaso, ahora = new Date()) {
  if (repaso.completada) return 'Hecha'
  if (repaso.cancelada) return 'Cancelada'
  const fecha = new Date(repaso.fechaProgramada)
  if (claveLocal(fecha) === claveLocal(ahora)) return 'Hoy'
  return fecha < ahora ? 'Vencida' : 'Futura'
}

export function coincideFiltroRepaso(repaso, filtro, ahora = new Date()) {
  const estado = estadoRepaso(repaso, ahora)
  if (filtro === 'todas') return true
  if (filtro === 'pendientes') return estado === 'Hoy' || estado === 'Futura' || estado === 'Vencida'
  if (filtro === 'hoy') return estado === 'Hoy'
  if (filtro === 'vencidas') return estado === 'Vencida'
  if (filtro === 'hechas') return estado === 'Hecha'
  return true
}
