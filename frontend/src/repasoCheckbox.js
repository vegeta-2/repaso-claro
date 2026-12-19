export function guardarCambioRepaso(repaso, completada, guardar) {
  if (!repaso || repaso.cancelada || Boolean(repaso.completada) === completada) {
    return Promise.resolve(null)
  }
  return guardar(repaso.id, completada)
}

export function repasoPuedeMarcarse(repaso, guardando = false) {
  return Boolean(repaso && !repaso.cancelada && !guardando)
}

export function temaConHistorialActualizado(tema, repasos) {
  const completados = repasos.filter((repaso) => repaso.completada)
  const hechos = completados
    .filter((repaso) => repaso.completada && repaso.fechaReal)
    .sort((primero, segundo) => new Date(primero.fechaReal) - new Date(segundo.fechaReal))
  const pendientes = repasos
    .filter((repaso) => !repaso.completada && !repaso.cancelada)
    .sort((primero, segundo) => new Date(primero.fechaProgramada) - new Date(segundo.fechaProgramada))
  const ultimo = hechos.at(-1)

  return {
    ...tema,
    cantidadRepasos: completados.length,
    fechaUltimoRepaso: ultimo?.fechaReal || null,
    ultimaRespuesta: ultimo?.respuesta || null,
    fechaSiguiente: pendientes[0]?.fechaProgramada || null,
  }
}
