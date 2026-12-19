import test from 'node:test'
import assert from 'node:assert/strict'
import { crearModeloGraficasCurso, temasParaCurso } from './cursoGraficas.js'

const hoy = '2026-12-17'

test('separa temas cuando cambia el curso seleccionado', () => {
  const temas = [
    { id: 1, cursoId: 10, nombre: 'Álgebra', fechaEstudio: '2026-12-16T08:00:00' },
    { id: 2, cursoId: 20, nombre: 'Células', fechaEstudio: '2026-12-16T09:00:00' },
  ]
  assert.deepEqual(temasParaCurso(temas, '20').map((tema) => tema.nombre), ['Células'])
  assert.deepEqual(temasParaCurso(temas, 'sin-curso'), [])
})

test('crea gráfica general y una serie con marcadores por cada tema', () => {
  const temas = [
    { id: 1, cursoId: 3, nombre: 'Tema A', fechaEstudio: '2026-12-16T08:00:00' },
    { id: 2, cursoId: 3, nombre: 'Tema B', fechaEstudio: '2026-12-15T08:00:00' },
  ]
  const modelo = crearModeloGraficasCurso(temas, {
    1: [{ id: 11, completada: true, fechaReal: '2026-12-17T10:00:00', fechaProgramada: '2026-12-17T08:00:00' }],
    2: [{ id: 22, completada: false, cancelada: false, fechaProgramada: '2026-12-18T08:00:00' }],
  }, hoy, 30)

  assert.equal(modelo.seriesTemas.length, 2)
  assert.equal(modelo.seriesTemas[0].marcadores[0].estado, 'Hecha')
  assert.equal(modelo.seriesTemas[1].marcadores[0].estado, 'Futura')
  assert.equal(modelo.diasHaciaAtras, 2)
  assert.equal(modelo.puntosGenerales.length, 33)
  assert.equal(modelo.puntosGenerales[2].dia, 0)
  assert.ok(modelo.puntosGenerales[2].retencion > 0)
  assert.equal(modelo.resumen.completados, 1)
})

test('sin temas produce un gráfico general vacío y sin retención inventada', () => {
  const modelo = crearModeloGraficasCurso([], {}, hoy, 14)
  assert.deepEqual(modelo.seriesTemas, [])
  assert.ok(modelo.puntosGenerales.every((punto) => punto.retencion === null))
  assert.equal(modelo.resumen.temasEstudiados, 0)
})

test('conserva la retención pasada y proyecta desde hoy para el horizonte elegido', () => {
  const tema = { id: 8, nombre: 'Tema antiguo', fechaEstudio: '2026-11-17T09:00:00' }
  const modelo = crearModeloGraficasCurso([tema], {}, hoy, 60)

  assert.equal(modelo.seriesTemas[0].diasTranscurridos, 30)
  assert.equal(modelo.seriesTemas[0].curva.puntos.length, 91)
  assert.equal(modelo.puntosGenerales[0].dia, -30)
  assert.equal(modelo.puntosGenerales.at(-1).dia, 60)
  assert.ok(modelo.puntosGenerales[30].retencion < modelo.puntosGenerales[0].retencion)
})

test('completar un checkbox actualiza marcadores y resumen sin recargar el curso', () => {
  const tema = { id: 4, cursoId: 5, nombre: 'Tema', fechaEstudio: '2026-12-16T10:00:00' }
  const historial = { 4: [{ id: 44, completada: false, cancelada: false, fechaProgramada: '2026-12-18T10:00:00' }] }
  const antes = crearModeloGraficasCurso([tema], historial, hoy, 30)
  historial[4][0] = {
    ...historial[4][0],
    completada: true,
    fechaReal: '2026-12-17T10:00:00',
    respuesta: 'BIEN',
  }
  const despues = crearModeloGraficasCurso([tema], historial, hoy, 30)
  assert.equal(antes.seriesTemas[0].marcadores[0].estado, 'Futura')
  assert.equal(despues.seriesTemas[0].marcadores[0].estado, 'Hecha')
  assert.equal(despues.resumen.completados, 1)
  assert.equal(despues.resumen.pendientes, 0)
})

test('un repaso marcado antes de su fecha usa la fecha real para mover la curva y conserva la programada', () => {
  const temaBase = {
    id: 9,
    cursoId: 5,
    nombre: 'Tema futuro',
    fechaEstudio: '2026-12-10T10:00:00',
  }
  const repaso = {
    id: 99,
    completada: false,
    cancelada: false,
    fechaProgramada: '2026-12-20T10:00:00',
  }
  const antes = crearModeloGraficasCurso([temaBase], { 9: [repaso] }, hoy, 30)
  const marcado = {
    ...repaso,
    completada: true,
    fechaReal: '2026-12-18T19:00:00',
  }
  const despues = crearModeloGraficasCurso(
    [{ ...temaBase, fechaUltimoRepaso: marcado.fechaReal }],
    { 9: [marcado] },
    hoy,
    30,
  )

  assert.equal(antes.seriesTemas[0].marcadores[0].fecha, repaso.fechaProgramada)
  assert.equal(despues.seriesTemas[0].marcadores[0].fecha, marcado.fechaReal)
  assert.equal(marcado.fechaProgramada, repaso.fechaProgramada)
  const retencionHoyAntes = antes.puntosGenerales.find((punto) => punto.dia === 0).retencion
  const retencionHoyDespues = despues.puntosGenerales.find((punto) => punto.dia === 0).retencion
  assert.ok(retencionHoyDespues > retencionHoyAntes)
})
