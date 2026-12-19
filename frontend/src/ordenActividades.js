export function moverActividad(actividades, idOrigen, idDestino) {
  const desde = actividades.findIndex((actividad) => actividad.id === idOrigen)
  const hasta = actividades.findIndex((actividad) => actividad.id === idDestino)
  if (desde < 0 || hasta < 0 || desde === hasta) return actividades

  const resultado = [...actividades]
  const [actividad] = resultado.splice(desde, 1)
  resultado.splice(hasta, 0, actividad)
  return resultado
}
