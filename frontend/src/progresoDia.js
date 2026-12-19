export function calcularProgreso(actividades) {
  const completadas = actividades.filter((actividad) => actividad.completada).length
  const total = actividades.length
  return {
    total,
    completadas,
    pendientes: total - completadas,
    porcentaje: total === 0 ? 0 : Math.round((completadas / total) * 100),
  }
}

function minutosDesdeMedianoche(hora) {
  const [horas, minutos] = hora.split(':').map(Number)
  return horas * 60 + minutos
}

function horaDesdeMinutos(minutos) {
  const horas = String(Math.floor(minutos / 60)).padStart(2, '0')
  const resto = String(minutos % 60).padStart(2, '0')
  return `${horas}:${resto}`
}

export function encontrarSiguienteHorarioLibre(actividades, horaPreferida, duracionMinutos) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(horaPreferida || '')) return null
  const duracion = Number(duracionMinutos)
  if (!Number.isInteger(duracion) || duracion < 5 || duracion > 1440) return null

  const ocupadas = actividades
    .filter((actividad) => !actividad.completada)
    .map((actividad) => ({
      inicio: minutosDesdeMedianoche(actividad.horaInicio),
      fin: minutosDesdeMedianoche(actividad.horaInicio) + actividad.duracionMinutos,
    }))
  const inicioPreferido = minutosDesdeMedianoche(horaPreferida)

  for (let inicio = inicioPreferido; inicio + duracion <= 1440;) {
    const fin = inicio + duracion
    if (!ocupadas.some((horario) => inicio < horario.fin && fin > horario.inicio)) {
      return horaDesdeMinutos(inicio)
    }
    inicio = Math.ceil((inicio + 1) / 15) * 15
  }
  return null
}

export function calcularHorariosSinCruces(actividades) {
  const pendientes = actividades
    .filter((actividad) => !actividad.completada)
    .map((actividad, indice) => ({
      ...actividad,
      indice,
      inicio: minutosDesdeMedianoche(actividad.horaInicio),
    }))
    .sort((a, b) => a.inicio - b.inicio || a.indice - b.indice)

  const acomodadas = []
  const horarios = []
  for (const actividad of pendientes) {
    const horaInicio = encontrarSiguienteHorarioLibre(
      acomodadas,
      actividad.horaInicio,
      actividad.duracionMinutos,
    )
    if (!horaInicio) return null
    acomodadas.push({ ...actividad, horaInicio })
    horarios.push({ id: actividad.id, horaInicio })
  }
  return horarios
}

export function encontrarCruces(actividades) {
  const pendientes = actividades
    .filter((actividad) => !actividad.completada)
    .map((actividad) => ({
      ...actividad,
      inicio: minutosDesdeMedianoche(actividad.horaInicio),
      fin: minutosDesdeMedianoche(actividad.horaInicio) + actividad.duracionMinutos,
    }))
    .sort((a, b) => a.inicio - b.inicio)
  const cruces = []

  for (let indice = 0; indice < pendientes.length; indice += 1) {
    for (let siguiente = indice + 1; siguiente < pendientes.length; siguiente += 1) {
      if (pendientes[siguiente].inicio >= pendientes[indice].fin) break
      cruces.push([pendientes[indice], pendientes[siguiente]])
    }
  }
  return cruces
}
