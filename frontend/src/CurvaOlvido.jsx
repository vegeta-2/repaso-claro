import { generarCurvaOlvido, diasEntre } from './curvaOlvido'

function fechaLegible(fecha) {
  if (!fecha) return 'fecha no registrada'
  return new Date(`${fecha}T12:00:00`).toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
  })
}

export default function CurvaOlvido({ tema, hoy }) {
  if (!tema) {
    return (
      <section className="panel curve-panel">
        <p className="eyebrow">ESTIMACIÓN DE RECUPERACIÓN</p>
        <h2>Curva del olvido</h2>
        <p className="curve-empty">Elige un tema para ver una estimación.</p>
      </section>
    )
  }

  const curva = generarCurvaOlvido(tema, hoy, 90)
  const ancho = 560
  const alto = 220
  const margenX = 38
  const margenY = 20
  const anchoGrafico = ancho - margenX * 2
  const altoGrafico = alto - margenY * 2
  const coordenadas = curva.puntos.map((punto) => {
    const x = margenX + (punto.dia / 90) * anchoGrafico
    const y = margenY + (1 - punto.retencion) * altoGrafico
    return `${x},${y}`
  }).join(' ')
  const anchor = tema.fechaUltimoRepaso || tema.fechaEstudio
  const elapsed = diasEntre(anchor, hoy)
  const retencionPorcentaje = Math.round(curva.retencionHoy * 100)
  const fechaRepaso = new Date(`${hoy}T12:00:00`)
  if (curva.diasHastaUmbral !== null) {
    fechaRepaso.setDate(fechaRepaso.getDate() + Math.max(0, curva.diasHastaUmbral - elapsed))
  }

  return (
    <section className="panel curve-panel">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">ESTIMACIÓN DE RECUPERACIÓN</p>
          <h2>{tema.nombre}</h2>
        </div>
        <span className="retention-pill">{retencionPorcentaje}% hoy</span>
      </div>
      <p className="curve-disclaimer">
        Estimación simplificada basada en la fecha de estudio y tus autoevaluaciones.
        No mide tu memoria real ni garantiza cuándo olvidarás.
      </p>
      <div className="chart-wrap" role="img" aria-label={`Estimación de retención para ${tema.nombre}`}>
        <svg viewBox={`0 0 ${ancho} ${alto}`} aria-hidden="true">
          {[0, 25, 50, 75, 100].map((valor) => {
            const y = margenY + ((100 - valor) / 100) * altoGrafico
            return (
              <g key={valor}>
                <line x1={margenX} x2={ancho - margenX} y1={y} y2={y} className="chart-grid" />
                <text x={margenX - 8} y={y + 3} textAnchor="end" className="chart-label">{valor}%</text>
              </g>
            )
          })}
          {[0, 15, 30, 45, 60, 75, 90].map((dia) => {
            const x = margenX + (dia / 90) * anchoGrafico
            return <text key={dia} x={x} y={alto - 3} textAnchor="middle" className="chart-label">{dia} d</text>
          })}
          <polyline points={coordenadas} className="chart-line" />
          {elapsed <= 90 && (
            <>
              <line
                x1={margenX + (elapsed / 90) * anchoGrafico}
                x2={margenX + (elapsed / 90) * anchoGrafico}
                y1={margenY}
                y2={alto - margenY}
                className="today-line"
              />
              <circle
                cx={margenX + (elapsed / 90) * anchoGrafico}
                cy={margenY + (1 - curva.retencionHoy) * altoGrafico}
                r="5"
                className="today-dot"
              />
            </>
          )}
          {tema.fechaUltimoRepaso && (
            <g>
              <line
                x1={margenX + (elapsed / 90) * anchoGrafico}
                x2={margenX + (elapsed / 90) * anchoGrafico}
                y1={margenY}
                y2={alto - margenY}
                className="review-line"
              />
            </g>
          )}
        </svg>
      </div>
      <div className="curve-details">
        <div><span>Último punto observado</span><strong>{tema.fechaUltimoRepaso ? fechaLegible(tema.fechaUltimoRepaso) : 'Estudio inicial'}</strong></div>
        <div><span>Días desde ese punto</span><strong>{elapsed}</strong></div>
        <div><span>Próximo repaso orientativo</span><strong>{tema.fechaSiguiente ? fechaLegible(tema.fechaSiguiente) : fechaLegible(fechaRepaso.toISOString().slice(0, 10))}</strong></div>
      </div>
    </section>
  )
}
