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
