export function crearContextoSonido(entorno = globalThis) {
  const Constructor = entorno?.AudioContext || entorno?.webkitAudioContext
  if (!Constructor) return null
  try {
    return new Constructor()
  } catch {
    return null
  }
}

export async function activarContextoSonido(contexto) {
  if (!contexto) return false
  try {
    if (contexto.state !== 'running') await contexto.resume()
    return contexto.state === 'running'
  } catch {
    return false
  }
}

export function reproducirSonidoRecordatorio(contexto) {
  if (!contexto || contexto.state !== 'running') return false
  try {
    const inicio = contexto.currentTime
    const tono = contexto.createOscillator()
    const volumen = contexto.createGain()
    tono.type = 'sine'
    tono.frequency.setValueAtTime(740, inicio)
    tono.frequency.setValueAtTime(880, inicio + 0.18)
    volumen.gain.setValueAtTime(0.0001, inicio)
    volumen.gain.exponentialRampToValueAtTime(0.16, inicio + 0.03)
    volumen.gain.setValueAtTime(0.16, inicio + 0.22)
    volumen.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.55)
    tono.connect(volumen)
    volumen.connect(contexto.destination)
    tono.start(inicio)
    tono.stop(inicio + 0.56)
    return true
  } catch {
    return false
  }
}
