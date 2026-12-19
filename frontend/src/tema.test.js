import assert from 'node:assert/strict'
import test from 'node:test'
import { CLAVE_TEMA, guardarTema, leerTema } from './tema.js'

function crearAlmacenamiento(valorInicial = null) {
  const valores = new Map()
  if (valorInicial) valores.set(CLAVE_TEMA, valorInicial)
  return {
    getItem: (clave) => valores.get(clave) ?? null,
    setItem: (clave, valor) => valores.set(clave, valor),
  }
}

test('usa el tema guardado aunque el sistema prefiera otro', () => {
  assert.equal(
    leerTema({ almacenamiento: crearAlmacenamiento('oscuro'), prefiereOscuro: false }),
    'oscuro',
  )
})

test('usa el tema del sistema si todavía no hay una preferencia guardada', () => {
  assert.equal(leerTema({ almacenamiento: crearAlmacenamiento(), prefiereOscuro: true }), 'oscuro')
  assert.equal(leerTema({ almacenamiento: crearAlmacenamiento(), prefiereOscuro: false }), 'claro')
})

test('guarda el tema elegido', () => {
  const almacenamiento = crearAlmacenamiento()

  assert.equal(guardarTema('oscuro', almacenamiento), true)
  assert.equal(almacenamiento.getItem(CLAVE_TEMA), 'oscuro')
})

test('continúa si el navegador no permite guardar la preferencia', () => {
  const almacenamiento = {
    getItem() {
      throw new Error('Almacenamiento no disponible')
    },
    setItem() {
      throw new Error('Almacenamiento no disponible')
    },
  }

  assert.equal(leerTema({ almacenamiento, prefiereOscuro: true }), 'oscuro')
  assert.equal(guardarTema('oscuro', almacenamiento), false)
})
