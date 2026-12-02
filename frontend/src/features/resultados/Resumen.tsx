import { BarrasHorizontales, DonutGenerico } from '../dashboard/Graficos'
import { ETIQUETA_SEVERIDAD, HEURISTICAS } from '../matrices/datos'
import type { NivelSeveridad } from '../matrices/datos'
import { resumenAccesibilidad } from '../matrices/estado'
import type { EstadoMatrices } from '../matrices/estado'
import { filasTrazabilidad } from '../matrices/seguimiento'
import type { Pestana } from './Resultados'

interface Props {
  estado: EstadoMatrices
  onPestana: (pestana: Pestana) => void
}

const COLOR_SEVERIDAD: Record<number, string> = { 4: '#7f1d1d', 3: '#b3261e', 2: '#d98a00', 1: '#1b6e43' }

/** Resumen visual del análisis: cuántos problemas hay, qué tan graves son y dónde están. */
export function Resumen({ estado, onPestana }: Props) {
  const filas = filasTrazabilidad(estado.heuristica, [])
  const porSeveridad = [4, 3, 2, 1].map((n) => ({
    etiqueta: ETIQUETA_SEVERIDAD[n as NivelSeveridad].replace(/^\d · /, ''),
    valor: filas.filter((f) => f.hallazgo.severidad === n).length,
    color: COLOR_SEVERIDAD[n],
  }))

  const porHeuristica = HEURISTICAS.map((h) => ({
    etiqueta: `H${h.id} · ${h.nombre}`,
    valor: filas.filter((f) => f.hallazgo.heuristica === h.id).length,
  }))
    .filter((f) => f.valor > 0)
    .sort((a, b) => b.valor - a.valor)

  const acc = resumenAccesibilidad(estado)
  const porAccesibilidad = [
    { etiqueta: 'Cumple', valor: acc.cumple, color: '#1b6e43' },
    { etiqueta: 'Parcial', valor: acc.parcial, color: '#d98a00' },
    { etiqueta: 'No cumple', valor: acc.no_cumple, color: '#b3261e' },
    { etiqueta: 'Sin revisar', valor: acc.sin_revisar, color: '#9aa3b8' },
  ]
  const revisados = acc.cumple + acc.parcial + acc.no_cumple

  const pantallas = new Map<string, number>()
  for (const f of filas) {
    const nombre = f.hallazgo.pantalla.trim() || 'Sin pantalla'
    pantallas.set(nombre, (pantallas.get(nombre) ?? 0) + 1)
  }
  const porPantalla = [...pantallas.entries()].map(([etiqueta, valor]) => ({ etiqueta, valor })).sort((a, b) => b.valor - a.valor)

  const urgentes = filas.slice(0, 3)

  if (filas.length === 0) {
    return (
      <section className="tarjeta" aria-labelledby="titulo-resumen">
        <h2 id="titulo-resumen">Resumen</h2>
        <p className="texto-suave">Todavía no hay problemas que resumir. Analiza una página para ver los gráficos.</p>
      </section>
    )
  }

  return (
    <section className="vista-resumen" aria-labelledby="titulo-resumen">
      <h2 id="titulo-resumen" className="sr-only">
        Resumen del análisis
      </h2>

      <div className="tarjeta urgentes">
        <div className="urgentes__cabecera">
          <h3>Lo más urgente</h3>
          <button type="button" className="enlace" onClick={() => onPestana('problemas')}>
            Ver los {filas.length} problemas
          </button>
        </div>
        <ol className="urgentes__lista">
          {urgentes.map(({ codigo, hallazgo: h }) => (
            <li key={h.id} className="urgente">
              <span className={`urgente__sev urgente__sev--${h.severidad >= 3 ? 'alta' : h.severidad === 2 ? 'media' : 'baja'}`}>
                {ETIQUETA_SEVERIDAD[h.severidad as NivelSeveridad]}
              </span>
              <div>
                <p className="urgente__titulo">
                  <strong>{codigo}</strong> {h.problema}
                </p>
                {h.mejora ? <p className="texto-suave">Mejora: {h.mejora}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="graficos">
        <DonutGenerico titulo="Problemas por gravedad" segmentos={porSeveridad} centro={{ valor: filas.length, texto: 'problemas' }} />
        <DonutGenerico
          titulo="Accesibilidad (WCAG 2.2)"
          segmentos={porAccesibilidad}
          centro={{ valor: `${revisados}/${revisados + acc.sin_revisar}`, texto: 'revisados' }}
        />
        <BarrasHorizontales titulo="Problemas por heurística" filas={porHeuristica} vacio="Sin problemas por heurística." />
        <BarrasHorizontales titulo="Problemas por pantalla" filas={porPantalla} vacio="Sin pantallas." />
      </div>
    </section>
  )
}
