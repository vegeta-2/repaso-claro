import test from 'node:test'
import assert from 'node:assert/strict'
import { moverActividad } from './ordenActividades.js'

test('mueve una actividad y conserva su fecha y estado', () => {
  const actividades = [
    { id: 1, fechaProgramada: '2026-12-17', completada: true, nombre: 'Lista' },
    { id: 2, fechaProgramada: '2026-12-17', completada: false, nombre: 'Lectura' },
    { id: 3, fechaProgramada: '2026-12-17', completada: false, nombre: 'Ejercicios' },
  ]

  const movidas = moverActividad(actividades, 3, 1)

  assert.deepEqual(movidas.map((actividad) => actividad.id), [3, 1, 2])
  assert.equal(movidas[1].fechaProgramada, '2026-12-17')
  assert.equal(movidas[1].completada, true)
  assert.deepEqual(actividades.map((actividad) => actividad.id), [1, 2, 3])
})

test('no cambia la lista si el elemento arrastrado no existe', () => {
  const actividades = [{ id: 1 }]
  assert.equal(moverActividad(actividades, 4, 1), actividades)
})
