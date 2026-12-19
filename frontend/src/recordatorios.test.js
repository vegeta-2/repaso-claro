import test from 'node:test'
import assert from 'node:assert/strict'
import {
  crearMensajeRecordatorio,
  debeAvisar,
  fechaClave,
  guardarPreferencias,
  leerPreferencias,
  tareasParaVista,
} from './recordatorios.js'

test('avisa al llegar la hora elegida, una vez por día', () => {
  const ahora = new Date(2026, 11, 17, 18, 5)
  assert.equal(debeAvisar(ahora, '18:00', null), true)
  assert.equal(debeAvisar(ahora, '18:00', fechaClave(ahora)), false)
  assert.equal(debeAvisar(new Date(2026, 11, 17, 17, 59), '18:00', null), false)
})

test('arma un aviso solo con las tareas que el estudiante eligió incluir', () => {
  const mensaje = crearMensajeRecordatorio({
    repasos: [{ id: 1 }],
    actividades: [{ completada: false }, { completada: true }],
    preferencias: { repasos: true, actividades: true },
  })
  assert.equal(mensaje.texto, 'Tienes 1 repaso y 1 actividad para hoy. Entra a RepasoClaro cuando puedas.')
  assert.equal(crearMensajeRecordatorio({
    repasos: [{ id: 1 }],
    actividades: [],
    preferencias: { repasos: false, actividades: true },
  }), null)
})

test('recupera preferencias válidas y conserva valores seguros ante datos dañados', () => {
  const datos = new Map([['repasoclaro.recordatorios', '{"activados":true,"hora":"07:30"}']])
  const storage = {
    getItem: (clave) => datos.get(clave),
    setItem: (clave, valor) => datos.set(clave, valor),
  }
  assert.deepEqual(leerPreferencias(storage), {
    activados: true,
    hora: '07:30',
    repasos: true,
    actividades: true,
    sonido: true,
  })
  guardarPreferencias({ ...leerPreferencias(storage), actividades: false }, storage)
  assert.equal(leerPreferencias(storage).actividades, false)
})

test('usa una hora inicial válida si el valor guardado no es una hora real', () => {
  const storage = {
    getItem: () => '{"hora":"29:89"}',
  }
  assert.equal(leerPreferencias(storage).hora, '18:00')
})

test('no dispara avisos si la hora no está configurada', () => {
  assert.equal(debeAvisar(new Date(2026, 11, 17, 18, 30), '', null), false)
})

test('separa repasos de actividades según la vista', () => {
  assert.deepEqual(
    tareasParaVista('/planificacion', [{ id: 1 }], [{ id: 2 }]),
    { repasos: [], actividades: [{ id: 2 }] },
  )
  assert.deepEqual(
    tareasParaVista('/cursos', [{ id: 1 }], [{ id: 2 }]),
    { repasos: [{ id: 1 }], actividades: [] },
  )
})
