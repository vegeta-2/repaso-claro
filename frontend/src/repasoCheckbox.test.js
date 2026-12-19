import test from 'node:test'
import assert from 'node:assert/strict'
import { actualizarEstadoRepaso } from './repasosApi.js'
import {
  guardarCambioRepaso,
  repasoPuedeMarcarse,
  temaConHistorialActualizado,
} from './repasoCheckbox.js'

test('guarda por API el clic en una fecha futura sin exigir que llegue ese día', async () => {
  const fetchOriginal = globalThis.fetch
  const llamadas = []
  globalThis.fetch = async (url, opciones) => {
    llamadas.push({ url, opciones })
    return new Response(
      JSON.stringify({ id: 21, completada: true, fechaProgramada: '2099-12-19T10:00:00' }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )
  }
  const repaso = {
    id: 21,
    completada: false,
    cancelada: false,
    fechaProgramada: '2099-12-19T10:00:00',
  }
  try {
    assert.equal(repasoPuedeMarcarse(repaso), true)
    const resultado = await guardarCambioRepaso(repaso, true, actualizarEstadoRepaso)

    assert.equal(llamadas[0].url, 'http://localhost:8081/api/repasos/21/estado')
    assert.equal(llamadas[0].opciones.method, 'PUT')
    assert.deepEqual(JSON.parse(llamadas[0].opciones.body), {
      completada: true,
      respuesta: null,
    })
    assert.equal(resultado.completada, true)
    assert.equal(repaso.fechaProgramada, '2099-12-19T10:00:00')
  } finally {
    globalThis.fetch = fetchOriginal
  }
})

test('ignora solo fechas canceladas y no repite solicitudes si el estado ya coincide', async () => {
  let llamadas = 0
  const guardar = async () => { llamadas += 1 }

  await guardarCambioRepaso({ id: 1, completada: false, cancelada: true }, true, guardar)
  await guardarCambioRepaso({ id: 2, completada: true, cancelada: false }, true, guardar)

  assert.equal(llamadas, 0)
  assert.equal(repasoPuedeMarcarse({ completada: false, cancelada: true }), false)
  assert.equal(repasoPuedeMarcarse({ completada: false, cancelada: false }, true), false)
})

test('recalcula el resumen del tema desde las fechas reales marcadas', () => {
  const tema = { id: 5, fechaUltimoRepaso: '2026-12-01T10:00:00', cantidadRepasos: 1 }
  const repasos = [
    { completada: true, cancelada: false, fechaReal: '2026-12-15T10:30:00', fechaProgramada: '2026-12-10T10:00:00' },
    { completada: true, cancelada: false, fechaReal: '2026-12-18T19:00:00', fechaProgramada: '2026-12-20T10:00:00' },
    { completada: false, cancelada: false, fechaProgramada: '2026-12-21T10:00:00' },
  ]

  const actualizado = temaConHistorialActualizado(tema, repasos)

  assert.equal(actualizado.fechaUltimoRepaso, '2026-12-18T19:00:00')
  assert.equal(actualizado.fechaSiguiente, '2026-12-21T10:00:00')
  assert.equal(actualizado.cantidadRepasos, 2)
})
