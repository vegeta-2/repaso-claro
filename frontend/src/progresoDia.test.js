import test from 'node:test'
import assert from 'node:assert/strict'
import { calcularProgreso, encontrarCruces } from './progresoDia.js'

test('calcula el avance diario y devuelve cero si no hay actividades', () => {
  assert.deepEqual(calcularProgreso([
    { completada: true },
    { completada: false },
    { completada: false },
  ]), { total: 3, completadas: 1, pendientes: 2, porcentaje: 33 })
  assert.deepEqual(calcularProgreso([]), {
    total: 0, completadas: 0, pendientes: 0, porcentaje: 0,
  })
})

test('detecta solo cruces de horario que se solapan de verdad', () => {
  const cruces = encontrarCruces([
    { id: 1, nombre: 'Lectura', horaInicio: '09:00', duracionMinutos: 60, completada: false },
    { id: 2, nombre: 'Ejercicios', horaInicio: '09:45', duracionMinutos: 30, completada: false },
    { id: 3, nombre: 'Repaso', horaInicio: '10:30', duracionMinutos: 30, completada: false },
    { id: 4, nombre: 'Terminada', horaInicio: '09:15', duracionMinutos: 60, completada: true },
  ])
  assert.deepEqual(cruces.map(([primera, segunda]) => [primera.id, segunda.id]), [[1, 2]])
})
