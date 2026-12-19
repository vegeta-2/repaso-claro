export function obtenerReconocimientoVoz(entorno = globalThis) {
  return entorno.SpeechRecognition || entorno.webkitSpeechRecognition || null
}

export function textoReconocido(evento) {
  const resultado = evento?.results?.[evento.resultIndex] || evento?.results?.[0]
  if (!resultado || resultado.isFinal === false) return ''
  return String(resultado[0]?.transcript || '').trim()
}

export function mensajeErrorVoz(error) {
  const mensajes = {
    'no-speech': 'No escuché nada. Intenta de nuevo o escribe el texto.',
    'audio-capture': 'No se encontró un micrófono disponible. Revisa la conexión o escribe el texto.',
    'not-allowed': 'El navegador bloqueó el micrófono o el reconocimiento. Permite el acceso en la configuración del sitio o escribe el texto.',
    'service-not-allowed': 'El navegador no permitió usar el reconocimiento de voz. Revisa el permiso del sitio o escribe el texto.',
    network: 'El reconocimiento de voz no está disponible por conexión. Escribe el texto manualmente.',
    'language-not-supported': 'El navegador no admite reconocimiento en español. Escribe el texto manualmente.',
    aborted: 'Se canceló el dictado. Puedes volver a intentarlo.',
  }
  return mensajes[error] || 'No se pudo usar el micrófono. Intenta de nuevo o escribe el texto.'
}
