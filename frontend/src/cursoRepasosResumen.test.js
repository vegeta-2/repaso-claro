import test from 'node:test'
import assert from 'node:assert/strict'
import { calcularRachaEstudio, resumirCurso } from './cursoRepasosResumen.js'

test('resume un curso sin temas sin inventar progreso', () => {
  assert.deepEqual(resumirCurso([], {}, new Date('2026-12-17T12:00:00')), {
    temasEstudiados: 0,
    completados: 0,
    pendientes: 0,
    vencidos: 0,
    completitud: 0,
  })
})

test('separa repasos completados, pendientes y vencidos', () => {
  const resumen = resumirCurso(
    [{ id: 1 }, { id: 2 }],
    {
      1: [{ completada: true, fechaReal: '2026-12-16T10:00:00' }],
      2: [
        { completada: false, cancelada: false, fechaProgramada: '2026-12-16T10:00:00' },
        { completada: false, cancelada: true, fechaProgramada: '2026-12-20T10:00:00' },
      ],
    },
    new Date('2026-12-17T12:00:00'),
  )
  assert.equal(resumen.temasEstudiados, 2)
  assert.equal(resumen.completados, 1)
  assert.equal(resumen.vencidos, 1)
  assert.equal(resumen.pendientes, 1)
  assert.equal(resumen.completitud, 50)
})

test('el resumen avanza al registrar un repaso hecho', () => {
  const repaso = {
    completada: false,
    cancelada: false,
    fechaProgramada: '2026-12-17T18:00:00',
  }
  const antes = resumirCurso([{ id: 1 }], { 1: [repaso] }, new Date('2026-12-17T12:00:00'))
  repaso.completada = true
  repaso.fechaReal = '2026-12-17T12:05:00'
  const despues = resumirCurso([{ id: 1 }], { 1: [repaso] }, new Date('2026-12-17T12:06:00'))

  assert.equal(antes.completados, 0)
  assert.equal(antes.pendientes, 1)
  assert.equal(despues.completados, 1)
  assert.equal(despues.pendientes, 0)
  assert.equal(despues.completitud, 100)
})

test('cuenta días seguidos solo con fechas observadas', () => {
  const racha = calcularRachaEstudio(
    ['2026-12-15', '2026-12-16', '2026-12-17'],
    new Date('2026-12-17T12:00:00'),
  )
  assert.equal(racha, 3)
})
