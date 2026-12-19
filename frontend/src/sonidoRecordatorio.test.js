import test from 'node:test'
import assert from 'node:assert/strict'
import {
  activarContextoSonido,
  crearContextoSonido,
  reproducirSonidoRecordatorio,
} from './sonidoRecordatorio.js'

test('crea el contexto de sonido cuando el navegador lo permite', () => {
  class AudioContextFalso {}
  assert.ok(crearContextoSonido({ AudioContext: AudioContextFalso }) instanceof AudioContextFalso)
  assert.equal(crearContextoSonido({}), null)
})

test('activa el sonido solo si el navegador permite reproducirlo', async () => {
  const contexto = {
    state: 'suspended',
    resume: async function () {
      this.state = 'running'
    },
  }
  assert.equal(await activarContextoSonido(contexto), true)
  assert.equal(await activarContextoSonido(null), false)
  assert.equal(await activarContextoSonido({ state: 'suspended', resume: async () => { throw Error('bloqueado') } }), false)
})

test('reproduce un tono corto de dos notas cuando el sonido está activo', () => {
  const llamadas = []
  const contexto = {
    state: 'running',
    currentTime: 2,
    destination: {},
    createOscillator: () => ({
      frequency: { setValueAtTime: (valor, tiempo) => llamadas.push(['frecuencia', valor, tiempo]) },
      connect: (destino) => llamadas.push(['conectar-tono', destino]),
      start: (tiempo) => llamadas.push(['iniciar', tiempo]),
      stop: (tiempo) => llamadas.push(['detener', tiempo]),
    }),
    createGain: () => ({
      gain: {
        setValueAtTime: (valor, tiempo) => llamadas.push(['volumen', valor, tiempo]),
        exponentialRampToValueAtTime: (valor, tiempo) => llamadas.push(['rampa', valor, tiempo]),
      },
      connect: (destino) => llamadas.push(['conectar-volumen', destino]),
    }),
  }
  assert.equal(reproducirSonidoRecordatorio(contexto), true)
  assert.deepEqual(llamadas.filter(([tipo]) => tipo === 'frecuencia'), [
    ['frecuencia', 740, 2],
    ['frecuencia', 880, 2.18],
  ])
  assert.equal(llamadas.some(([tipo]) => tipo === 'iniciar'), true)
  assert.equal(reproducirSonidoRecordatorio({ state: 'suspended' }), false)
})
