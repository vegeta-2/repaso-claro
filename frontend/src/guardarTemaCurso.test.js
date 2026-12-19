import test from 'node:test'
import assert from 'node:assert/strict'
import {
  guardarTemaYConfirmarPersistencia,
  reintentarCargaFechasTema,
} from './guardarTemaCurso.js'

const tema = { nombre: 'Prueba', notas: 'Notas', fechaEstudio: '2026-12-18T08:00' }

test('guarda el tema, lo vuelve a leer y carga sus fechas antes de confirmar', async () => {
  const llamadas = []
  const resultado = await guardarTemaYConfirmarPersistencia({
    cursoId: '12',
    tema,
    crearTema: async (datos) => {
      llamadas.push(['crear', datos])
      return { id: 21, ...datos }
    },
    listarTemas: async (cursoId) => {
      llamadas.push(['listar', cursoId])
      return [{ id: 21, cursoId: 12, nombre: tema.nombre }]
    },
    listarHistorialRepasos: async (temaId) => {
      llamadas.push(['historial', temaId])
      return [{ id: 1, fechaProgramada: '2026-12-19T08:00' }]
    },
  })

  assert.equal(resultado.tema.id, 21)
  assert.equal(resultado.historialPorTema[21].length, 1)
  assert.deepEqual(llamadas[0], ['crear', { ...tema, cursoId: 12 }])
  assert.deepEqual(llamadas[1], ['listar', 12])
  assert.deepEqual(llamadas[2], ['historial', 21])
})

test('no confirma el guardado si el tema no aparece al volver a cargar', async () => {
  await assert.rejects(
    guardarTemaYConfirmarPersistencia({
      cursoId: 12,
      tema,
      crearTema: async () => ({ id: 21 }),
      listarTemas: async () => [],
      listarHistorialRepasos: async () => [],
    }),
    /no aparece al volver a cargar/,
  )
})

test('muestra el error del servidor y no altera los datos del formulario', async () => {
  const formularioAntes = { ...tema }
  await assert.rejects(
    guardarTemaYConfirmarPersistencia({
      cursoId: 12,
      tema: formularioAntes,
      crearTema: async () => { throw new Error('No se encontró el curso.') },
      listarTemas: async () => [],
      listarHistorialRepasos: async () => [],
    }),
    /No se encontró el curso\./,
  )
  assert.deepEqual(formularioAntes, tema)
})

test('si el tema se guardó pero falló la consulta, reintenta sin volver a crearlo', async () => {
  let creaciones = 0
  let consultasHistorial = 0
  const temaGuardado = { id: 21, cursoId: 12, nombre: tema.nombre }
  const listarTemas = async () => [temaGuardado]
  const listarHistorialRepasos = async () => {
    consultasHistorial += 1
    if (consultasHistorial === 1) throw new Error('Error temporal (HTTP 500)')
    return [{ id: 1, fechaProgramada: '2026-12-19T08:00' }]
  }

  let errorInicial
  try {
    await guardarTemaYConfirmarPersistencia({
      cursoId: 12,
      tema,
      crearTema: async () => {
        creaciones += 1
        return temaGuardado
      },
      listarTemas,
      listarHistorialRepasos,
    })
  } catch (error) {
    errorInicial = error
  }

  assert.match(errorInicial.message, /no vuelvas a guardarlo/i)
  assert.deepEqual(errorInicial.confirmacionPendiente.temas, [temaGuardado])
  assert.deepEqual(errorInicial.confirmacionPendiente.temasPendientes, [21])

  const resultado = await reintentarCargaFechasTema({
    pendiente: errorInicial.confirmacionPendiente,
    listarTemas,
    listarHistorialRepasos,
  })

  assert.equal(resultado.tema.id, 21)
  assert.equal(resultado.historialPorTema[21].length, 1)
  assert.equal(creaciones, 1)
  assert.equal(consultasHistorial, 2)
})
