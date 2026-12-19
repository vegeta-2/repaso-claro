export function ordenarRepasosPendientes(cursos, temas, historialPorTema) {
  const cursosPorId = new Map((cursos || []).map((curso) => [String(curso.id), curso]))
  const temasPorId = new Map((temas || []).map((tema) => [String(tema.id), tema]))

  return Object.entries(historialPorTema || {})
    .flatMap(([temaId, repasos]) => {
      const tema = temasPorId.get(String(temaId))
      if (!tema) return []
      const curso = cursosPorId.get(String(tema.cursoId))
      return (repasos || [])
        .filter((repaso) => !repaso.completada && !repaso.cancelada)
        .map((repaso) => ({ repaso, tema, curso }))
    })
    .sort((primero, segundo) => (
      new Date(primero.repaso.fechaProgramada) - new Date(segundo.repaso.fechaProgramada)
      || String(primero.curso?.nombre || '').localeCompare(String(segundo.curso?.nombre || ''), 'es')
      || String(primero.tema.nombre || '').localeCompare(String(segundo.tema.nombre || ''), 'es')
      || Number(primero.repaso.id) - Number(segundo.repaso.id)
    ))
}
