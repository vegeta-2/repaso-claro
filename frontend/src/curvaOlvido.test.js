import test from 'node:test'
import assert from 'node:assert/strict'
import {
  diasEntre,
  estabilidadEstimada,
  generarCurvaOlvido,
} from './curvaOlvido.js'

test('días límite no puede ser negativo y maneja una fecha inválida', () => {
  assert.equal(diasEntre('2026-12-20', '2026-12-17'), 0)
  assert.equal(diasEntre('sin-fecha', '2026-12-17'), 0)
})

test('genera una curva sin repasos desde la fecha de estudio', () => {
  const tema = {
    fechaEstudio: '2026-12-17',
    intervaloDias: 1,
  }
  const curva = generarCurvaOlvido(tema, '2026-12-17', 30)
  assert.equal(curva.puntos.length, 31)
  assert.equal(curva.puntos[0].retencion, 1)
  assert.equal(curva.retencionHoy, 1)
  assert.equal(curva.puntos[30].retencion < curva.puntos[0].retencion, true)
})

test('marca el límite recomendado antes de salir de 70 por ciento', () => {
  const curva = generarCurvaOlvido({
    fechaEstudio: '2026-12-17',
    fechaUltimoRepaso: '2026-12-17',
    intervaloDias: 3,
  }, '2026-12-17', 90)
  assert.ok(curva.diasHastaUmbral >= 1)
  assert.ok(curva.diasHastaUmbral <= 90)
  assert.ok(curva.puntos[curva.diasHastaUmbral].retencion <= 0.7)
})

test('sin tema no inventa una curva', () => {
  assert.deepEqual(generarCurvaOlvido(null, '2026-12-17'), {
    puntos: [],
    estabilidad: 0,
    retencionHoy: null,
    diasHastaUmbral: null,
  })
})

test('una respuesta difícil reduce la estabilidad estimada', () => {
  const dificil = estabilidadEstimada({ intervaloDias: 7, ultimaRespuesta: 'NO_RECORDO' })
  const facil = estabilidadEstimada({ intervaloDias: 7, ultimaRespuesta: 'FACIL' })
  assert.ok(dificil < facil)
})
