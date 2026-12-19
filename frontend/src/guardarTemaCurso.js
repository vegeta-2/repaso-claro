function crearErrorConfirmacion(mensaje, contexto, causa = null) {
  const error = new Error(mensaje, causa ? { cause: causa } : undefined)
  error.confirmacionPendiente = contexto
  return error
}

async function cargarHistoriales(temas, ids, listarHistorialRepasos, anteriores = {}) {
  const temasPorId = new Map(temas.map((tema) => [String(tema.id), tema]))
  const temasPendientes = ids
    .map((id) => temasPorId.get(String(id)))
    .filter(Boolean)
  const resultados = await Promise.allSettled(temasPendientes.map(async (tema) => [
    tema.id,
    await listarHistorialRepasos(tema.id),
  ]))
  const historialPorTema = { ...anteriores }
  const idsFallidos = []
  const errores = []

  resultados.forEach((resultado, indice) => {
    const tema = temasPendientes[indice]
    if (resultado.status === 'fulfilled' && resultado.value[1]?.length) {
      historialPorTema[resultado.value[0]] = resultado.value[1]
    } else {
      idsFallidos.push(tema.id)
      errores.push(resultado.status === 'rejected'
        ? resultado.reason
        : new Error('El servidor no devolvió fechas para este tema.'))
    }
  })

  return { historialPorTema, idsFallidos, errores }
}

function mensajeDeFalloHistorial(error) {
  return `El tema quedó guardado, pero no se pudieron cargar sus fechas de repaso. `
    + `No vuelvas a guardarlo: pulsa «Reintentar carga de fechas». ${error?.message || error}`
}

export async function guardarTemaYConfirmarPersistencia({
  cursoId,
  tema,
  crearTema,
  listarTemas,
  listarHistorialRepasos,
}) {
  const cursoIdNumerico = Number(cursoId)
  const creado = await crearTema({ ...tema, cursoId: cursoIdNumerico })
  if (creado?.id == null) {
    throw new Error('El servidor no confirmó el guardado del tema.')
  }

  let temas
  try {
    temas = await listarTemas(cursoIdNumerico)
  } catch (error) {
    const contexto = {
      cursoId: cursoIdNumerico,
      temaId: creado.id,
      tema: creado,
      temas: [],
      historialPorTema: {},
      temasPendientes: [creado.id],
    }
    throw crearErrorConfirmacion(
      `El tema fue enviado, pero no se pudo confirmar su lectura. `
        + `Reintenta la carga, no vuelvas a crear el tema. ${error.message}`,
      contexto,
      error,
    )
  }

  const temaGuardado = temas.find((item) => String(item.id) === String(creado.id))
  if (!temaGuardado) {
    throw crearErrorConfirmacion(
      'El tema fue enviado, pero no aparece al volver a cargar el curso. Reintenta la lectura sin volver a crearlo.',
      {
        cursoId: cursoIdNumerico,
        temaId: creado.id,
        tema: creado,
        temas,
        historialPorTema: {},
        temasPendientes: [creado.id],
      },
    )
  }

  const { historialPorTema, idsFallidos, errores } = await cargarHistoriales(
    temas,
    temas.map((item) => item.id),
    listarHistorialRepasos,
  )
  if (idsFallidos.length > 0) {
    const contexto = {
      cursoId: cursoIdNumerico,
      temaId: temaGuardado.id,
      tema: temaGuardado,
      temas,
      historialPorTema,
      temasPendientes: idsFallidos,
    }
    throw crearErrorConfirmacion(
      mensajeDeFalloHistorial(errores[0]),
      contexto,
    )
  }

  return { tema: temaGuardado, temas, historialPorTema }
}

export async function reintentarCargaFechasTema({
  pendiente,
  listarTemas,
  listarHistorialRepasos,
}) {
  let temas
  try {
    temas = await listarTemas(pendiente.cursoId)
  } catch (error) {
    throw crearErrorConfirmacion(
      `El tema sigue guardado, pero aún no se pudo leer su curso. ${error.message}`,
      pendiente,
      error,
    )
  }

  const temaGuardado = temas.find((item) => String(item.id) === String(pendiente.temaId))
  if (!temaGuardado) {
    throw crearErrorConfirmacion(
      'El tema guardado todavía no aparece al volver a cargar el curso. Intenta de nuevo.',
      { ...pendiente, temas },
    )
  }

  const { historialPorTema, idsFallidos, errores } = await cargarHistoriales(
    temas,
    pendiente.temasPendientes,
    listarHistorialRepasos,
    pendiente.historialPorTema,
  )
  if (idsFallidos.length > 0) {
    throw crearErrorConfirmacion(
      mensajeDeFalloHistorial(errores[0]),
      {
        ...pendiente,
        tema: temaGuardado,
        temas,
        historialPorTema,
        temasPendientes: idsFallidos,
      },
    )
  }

  const historialTema = historialPorTema[temaGuardado.id]
  if (!historialTema?.length) {
    throw crearErrorConfirmacion(
      'El tema está guardado, pero aún no aparecen sus fechas. Puedes reintentar sin crear otro tema.',
      {
        ...pendiente,
        tema: temaGuardado,
        temas,
        historialPorTema,
        temasPendientes: [temaGuardado.id],
      },
    )
  }

  return { tema: temaGuardado, temas, historialPorTema }
}
