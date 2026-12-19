import test from 'node:test'
import assert from 'node:assert/strict'
import { actualizarEstadoRepaso, listarTemas } from './repasosApi.js'

test('omitir curso no envía el texto undefined como filtro', async () => {
  const llamadas = []
  const fetchOriginal = globalThis.fetch
  globalThis.fetch = async (url) => {
    llamadas.push(url)
    return new Response('[]', { status: 200 })
  }

  try {
    assert.deepEqual(await listarTemas(), [])
    assert.equal(llamadas[0], 'http://localhost:8081/api/temas')
  } finally {
    globalThis.fetch = fetchOriginal
  }
})

test('filtra temas por curso cuando se entrega un curso', async () => {
  const llamadas = []
  const fetchOriginal = globalThis.fetch
  globalThis.fetch = async (url) => {
    llamadas.push(url)
    return new Response('[]', { status: 200 })
  }

  try {
    assert.deepEqual(await listarTemas(6), [])
    assert.equal(llamadas[0], 'http://localhost:8081/api/temas?cursoId=6')
  } finally {
    globalThis.fetch = fetchOriginal
  }
})

test('conserva el mensaje concreto de un error del backend', async () => {
  const fetchOriginal = globalThis.fetch
  globalThis.fetch = async () => new Response(
    JSON.stringify({ detail: 'No se encontró el curso.' }),
    { status: 404, headers: { 'Content-Type': 'application/json' } },
  )

  try {
    await assert.rejects(listarTemas(), /No se encontró el curso\./)
  } finally {
    globalThis.fetch = fetchOriginal
  }
})

test('muestra el código y el error HTTP aunque el servidor no envíe detalle', async () => {
  const fetchOriginal = globalThis.fetch
  globalThis.fetch = async () => new Response(
    JSON.stringify({
      timestamp: '2026-12-18T10:00:00',
      status: 500,
      error: 'Internal Server Error',
      path: '/api/temas',
    }),
    { status: 500, headers: { 'Content-Type': 'application/json' } },
  )

  try {
    await assert.rejects(listarTemas(5), /Internal Server Error \(HTTP 500\)/)
  } finally {
    globalThis.fetch = fetchOriginal
  }
})

test('prefiere el detalle accionable del backend y agrega el estado HTTP', async () => {
  const fetchOriginal = globalThis.fetch
  globalThis.fetch = async () => new Response(
    JSON.stringify({ detail: 'Actualiza la columna respuesta para aceptar NULL.' }),
    { status: 500, headers: { 'Content-Type': 'application/json' } },
  )

  try {
    await assert.rejects(
      listarTemas(5),
      /Actualiza la columna respuesta para aceptar NULL\. \(HTTP 500\)/,
    )
  } finally {
    globalThis.fetch = fetchOriginal
  }
})

test('marcar un repaso hecho no requiere una valoración', async () => {
  const llamadas = []
  const fetchOriginal = globalThis.fetch
  globalThis.fetch = async (url, opciones) => {
    llamadas.push({ url, opciones })
    return new Response('{"completada":true,"respuesta":null}', { status: 200 })
  }

  try {
    await actualizarEstadoRepaso(12, true)
    assert.equal(llamadas[0].url, 'http://localhost:8081/api/repasos/12/estado')
    assert.equal(llamadas[0].opciones.method, 'PUT')
    assert.deepEqual(JSON.parse(llamadas[0].opciones.body), {
      completada: true,
      respuesta: null,
    })
  } finally {
    globalThis.fetch = fetchOriginal
  }
})

test('explica un 403 del backend una sola vez y señala que puede estar desactualizado', async () => {
  const fetchOriginal = globalThis.fetch
  globalThis.fetch = async () => new Response('Forbidden', {
    status: 403,
    headers: { 'Content-Type': 'text/plain' },
  })

  try {
    await assert.rejects(
      actualizarEstadoRepaso(21, true),
      /El backend bloqueó esta acción\. Reinícialo con la versión actualizada\. \(HTTP 403\)/,
    )
  } finally {
    globalThis.fetch = fetchOriginal
  }
})
