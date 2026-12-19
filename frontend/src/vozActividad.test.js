import test from 'node:test'
import assert from 'node:assert/strict'
import {
  mensajeErrorVoz,
  obtenerReconocimientoVoz,
  textoReconocido,
} from './vozActividad.js'

test('detecta reconocimiento de voz estándar y la versión de Chrome', () => {
  function Reconocimiento() {}
  assert.equal(obtenerReconocimientoVoz({ SpeechRecognition: Reconocimiento }), Reconocimiento)
  assert.equal(obtenerReconocimientoVoz({ webkitSpeechRecognition: Reconocimiento }), Reconocimiento)
  assert.equal(obtenerReconocimientoVoz({}), null)
})

test('devuelve solo una transcripción final y limpia el texto', () => {
  const evento = {
    resultIndex: 0,
    results: [{ isFinal: true, 0: { transcript: '  Repasar biología  ' } }],
  }
  assert.equal(textoReconocido(evento), 'Repasar biología')
  assert.equal(textoReconocido({ results: [{ isFinal: false, 0: { transcript: 'temporal' } }] }), '')
})

test('explica los errores de permiso, micrófono y servicio', () => {
  assert.match(mensajeErrorVoz('not-allowed'), /bloqueó el micrófono/)
  assert.match(mensajeErrorVoz('audio-capture'), /micrófono disponible/)
  assert.match(mensajeErrorVoz('network'), /conexión/)
  assert.match(mensajeErrorVoz('otro-error'), /escribe el texto/)
})
