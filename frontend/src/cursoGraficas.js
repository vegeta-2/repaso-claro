import { diasEntre, generarCurvaOlvido } from './curvaOlvido.js'
import { resumirCurso } from './cursoRepasosResumen.js'
import { estadoRepaso } from './repasoTimeline.js'

export function crearModeloGraficasCurso(temas, historialPorTema, hoy, horizonteDias = 30) {
  const fechaReferencia = new Date(`${hoy}T12:00:00`)
  const seriesTemas = temas.map((tema) => {
    const ancla = (tema.fechaUltimoRepaso || tema.fechaEstudio)?.slice(0, 10)
    const diasTranscurridos = diasEntre(ancla, hoy)
    const temaCurva = {
      ...tema,
      fechaEstudio: tema.fechaEstudio?.slice(0, 10),
      fechaUltimoRepaso: tema.fechaUltimoRepaso?.slice(0, 10),
    }
    const curva = generarCurvaOlvido(temaCurva, hoy, diasTranscurridos + horizonteDias)
    const repasos = historialPorTema[tema.id] || []
    return {
      tema,
      curva,
      diasTranscurridos,
      repasos,
      marcadores: repasos.map((repaso) => ({
        repaso,
        estado: estadoRepaso(repaso, fechaReferencia),
        fecha: repaso.completada ? repaso.fechaReal : repaso.fechaProgramada,
      })),
    }
  })

  const diasHaciaAtras = Math.min(
    30,
    seriesTemas.reduce((maximo, serie) => Math.max(maximo, serie.diasTranscurridos), 0),
  )
  const puntosGenerales = Array.from({ length: diasHaciaAtras + horizonteDias + 1 }, (_, indice) => {
    const dia = indice - diasHaciaAtras
    const retenciones = seriesTemas
      .map((serie) => {
        const desdeAncla = serie.diasTranscurridos + dia
        return desdeAncla >= 0
          ? Math.exp(-desdeAncla / serie.curva.estabilidad)
          : null
      })
      .filter((retencion) => Number.isFinite(retencion))
    return {
      dia,
      retencion: retenciones.length
        ? retenciones.reduce((suma, valor) => suma + valor, 0) / retenciones.length
        : null,
    }
  })

  return {
    seriesTemas,
    puntosGenerales,
    diasHaciaAtras,
    resumen: resumirCurso(temas, historialPorTema),
  }
}

export function temasParaCurso(temas, cursoId) {
  return (temas || []).filter((tema) => String(tema.cursoId) === String(cursoId))
}
