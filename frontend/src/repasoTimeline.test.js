import test from 'node:test'
import assert from 'node:assert/strict'
import { coincideFiltroRepaso, estadoRepaso } from './repasoTimeline.js'

const ahora = new Date('2026-12-17T12:00:00')

test('clasifica fechas vencidas, de hoy y futuras usando fecha y hora', () => {
  assert.equal(estadoRepaso({ fechaProgramada: '2026-12-16T12:00:00' }, ahora), 'Vencida')
  assert.equal(estadoRepaso({ fechaProgramada: '2026-12-17T18:00:00' }, ahora), 'Hoy')
  assert.equal(estadoRepaso({ fechaProgramada: '2026-12-18T12:00:00' }, ahora), 'Futura')
})

test('el estado hecho prevalece aunque la fecha programada ya haya pasado', () => {
  const repaso = { completada: true, fechaProgramada: '2026-12-10T12:00:00' }
  assert.equal(estadoRepaso(repaso, ahora), 'Hecha')
  assert.equal(coincideFiltroRepaso(repaso, 'hechas', ahora), true)
  assert.equal(coincideFiltroRepaso(repaso, 'vencidas', ahora), false)
})

test('no fabrica fechas si el tema aún no tiene repasos', () => {
  assert.deepEqual([].filter((repaso) => coincideFiltroRepaso(repaso, 'todas', ahora)), [])
})
