export function diasEntre(fechaDesde, fechaHasta) {
  const desde = new Date(`${fechaDesde}T12:00:00`)
  const hasta = new Date(`${fechaHasta}T12:00:00`)
  if (Number.isNaN(desde.getTime()) || Number.isNaN(hasta.getTime())) return 0
  return Math.max(0, Math.round((hasta - desde) / 86_400_000))
}

export function estabilidadEstimada(tema) {
  if (!tema) return 2
  const respuesta = tema.ultimaRespuesta
  const factor = respuesta === 'NO_RECORDO' ? 0.55
    : respuesta === 'CON_DUDA' ? 0.8
      : respuesta === 'BIEN' ? 1.35
        : respuesta === 'FACIL' ? 1.8
          : 1
  const intervalo = Number.isInteger(tema.intervaloDias) && tema.intervaloDias > 0
    ? tema.intervaloDias
    : 1
  return Math.max(1, Math.round(intervalo * factor * 10) / 10)
}

export function generarCurvaOlvido(tema, hoy, horizonteDias = 90) {
  if (!tema) return { puntos: [], estabilidad: 0, retencionHoy: null, diasHastaUmbral: null }
  const valido = Number.isInteger(horizonteDias) && horizonteDias >= 1
  const horizonte = valido ? horizonteDias : 90
  const anchor = tema.fechaUltimoRepaso || tema.fechaEstudio
  const estabilidad = estabilidadEstimada(tema)
  const puntos = []

  for (let dia = 0; dia <= horizonte; dia++) {
    const retencion = dia === 0
      ? 1
      : Math.exp(-dia / estabilidad)
    puntos.push({ dia, retencion: Math.max(0, Math.min(1, retencion)) })
  }

  const elapsed = diasEntre(anchor, hoy)
  const retencionHoy = Math.exp(-elapsed / estabilidad)
  let diasHastaUmbral = null
  for (let dia = elapsed; dia <= horizonte; dia++) {
    if (Math.exp(-dia / estabilidad) <= 0.7) {
      diasHastaUmbral = dia
      break
    }
  }

  return {
    puntos,
    estabilidad,
    retencionHoy: Math.max(0, Math.min(1, retencionHoy)),
    diasHastaUmbral,
  }
}
