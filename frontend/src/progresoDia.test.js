import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calcularHorariosSinCruces,
  calcularProgreso,
  encontrarCruces,
  encontrarSiguienteHorarioLibre,
} from './progresoDia.js'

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

test('elige el siguiente horario libre y deja terminar una tarea justo al comenzar la otra', () => {
  const actividades = [
    { horaInicio: '09:00', duracionMinutos: 60, completada: false },
    { horaInicio: '10:00', duracionMinutos: 30, completada: true },
  ]
  assert.equal(encontrarSiguienteHorarioLibre(actividades, '09:00', 60), '10:00')
  assert.equal(encontrarSiguienteHorarioLibre(actividades, '10:00', 30), '10:00')
})

test('acomoda las actividades pendientes sin cambiar el orden de las que empiezan juntas', () => {
  const actividades = [
    { id: 1, horaInicio: '09:00', duracionMinutos: 60, completada: false },
    { id: 2, horaInicio: '09:00', duracionMinutos: 60, completada: false },
    { id: 3, horaInicio: '10:00', duracionMinutos: 30, completada: false },
    { id: 4, horaInicio: '09:00', duracionMinutos: 60, completada: true },
  ]
  assert.deepEqual(calcularHorariosSinCruces(actividades), [
    { id: 1, horaInicio: '09:00' },
    { id: 2, horaInicio: '10:00' },
    { id: 3, horaInicio: '11:00' },
  ])
})

test('devuelve que no hay horario libre si la duración no cabe antes de medianoche', () => {
  assert.equal(encontrarSiguienteHorarioLibre([], '23:30', 60), null)
})

test('mantiene la hora elegida si no hay actividades pendientes que se crucen', () => {
  assert.equal(encontrarSiguienteHorarioLibre([
    { horaInicio: '09:00', duracionMinutos: 60, completada: true },
  ], '09:00', 60), '09:00')
})
