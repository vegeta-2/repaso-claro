export const CLAVE_TEMA = 'repasoclaro.tema'

export function leerTema({
  almacenamiento = globalThis.localStorage,
  prefiereOscuro = globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
} = {}) {
  try {
    const temaGuardado = almacenamiento?.getItem(CLAVE_TEMA)
    if (temaGuardado === 'claro' || temaGuardado === 'oscuro') return temaGuardado
  } catch {
    // Si el navegador bloquea el almacenamiento, se usa el tema del sistema.
  }
  return prefiereOscuro ? 'oscuro' : 'claro'
}

export function guardarTema(tema, almacenamiento = globalThis.localStorage) {
  try {
    almacenamiento?.setItem(CLAVE_TEMA, tema)
    return true
  } catch {
    return false
  }
}
