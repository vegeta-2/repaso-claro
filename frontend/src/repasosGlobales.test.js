import test from 'node:test'
import assert from 'node:assert/strict'
import { ordenarRepasosPendientes } from './repasosGlobales.js'

test('ordena globalmente vencidos antiguos primero y después los futuros, sin incluir hechos ni cancelados', () => {
  const cursos = [{ id: 1, nombre: 'Historia' }, { id: 2, nombre: 'Matemáticas' }]
  const temas = [
    { id: 11, cursoId: 1, nombre: 'Revolución' },
    { id: 22, cursoId: 2, nombre: 'Fracciones' },
  ]
  const historial = {
    11: [
      { id: 1, fechaProgramada: '2026-12-19T10:00:00', completada: false, cancelada: false },
      { id: 2, fechaProgramada: '2026-12-17T10:00:00', completada: false, cancelada: false },
      { id: 3, fechaProgramada: '2026-12-16T10:00:00', completada: true, cancelada: false },
    ],
    22: [
      { id: 4, fechaProgramada: '2026-12-15T10:00:00', completada: false, cancelada: false },
      { id: 5, fechaProgramada: '2026-12-20T10:00:00', completada: false, cancelada: false },
      { id: 6, fechaProgramada: '2026-12-18T10:00:00', completada: false, cancelada: true },
    ],
  }

  const resultado = ordenarRepasosPendientes(cursos, temas, historial)

  assert.deepEqual(resultado.map(({ repaso }) => repaso.id), [4, 2, 1, 5])
  assert.equal(resultado[0].curso.nombre, 'Matemáticas')
  assert.equal(resultado[0].tema.nombre, 'Fracciones')
})

test('no inventa repasos cuando no hay cursos, temas o historial', () => {
  assert.deepEqual(ordenarRepasosPendientes([], [], {}), [])
  assert.deepEqual(ordenarRepasosPendientes([{ id: 1 }], [], { 1: [{ id: 2 }] }), [])
})

test('el resultado global conserva las fechas para actualizar estado sin mover el horario', () => {
  const programada = '2026-12-25T13:45:00'
  const [fila] = ordenarRepasosPendientes(
    [{ id: 1, nombre: 'Ciencias' }],
    [{ id: 10, cursoId: 1, nombre: 'Energía' }],
    { 10: [{ id: 20, fechaProgramada: programada, completada: false, cancelada: false }] },
  )

  assert.equal(fila.repaso.fechaProgramada, programada)
  assert.equal(fila.repaso.completada, false)
})
