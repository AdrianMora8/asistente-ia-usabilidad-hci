import type { ReactNode } from 'react'
import { ETIQUETA_RESULTADO } from '../../lib/etiquetas'
import type { Resultado } from '../../types/contrato'
import type { FilaTarea } from './metricas'

/** Gráficos sencillos hechos con SVG y CSS. Los datos exactos están en las listas y en la tabla de debajo. */

interface PropsMarco {
  titulo: string
  descripcion: string
  children: ReactNode
}

function Marco({ titulo, descripcion, children }: PropsMarco) {
  return (
    <figure className="grafico">
      <figcaption className="grafico__titulo">{titulo}</figcaption>
      <p className="sr-only">{descripcion}</p>
      <div aria-hidden="true">{children}</div>
    </figure>
  )
}

const COLOR_RESULTADO: Record<Resultado, string> = {
  si: 'var(--success)',
  con_ayuda: '#d98a00',
  no: 'var(--danger)',
}

const RADIO = 52
const CIRCUNFERENCIA = 2 * Math.PI * RADIO

interface PropsDonut {
  resultados: Record<Resultado, number>
  total: number
  tasaExito: number
}

export function DonutResultados({ resultados, total, tasaExito }: PropsDonut) {
  const orden: Resultado[] = ['si', 'con_ayuda', 'no']
  let acumulado = 0
  const segmentos = orden.map((r) => {
    const largo = total === 0 ? 0 : (resultados[r] / total) * CIRCUNFERENCIA
    const segmento = { r, largo, desfase: -acumulado }
    acumulado += largo
    return segmento
  })
  const descripcion = orden.map((r) => `${ETIQUETA_RESULTADO[r]}: ${resultados[r]}`).join('; ')

  return (
    <Marco titulo="Resultado de las tareas" descripcion={`Gráfico circular. ${descripcion}. Tasa de éxito ${tasaExito} por ciento.`}>
      <div className="donut">
        <svg viewBox="0 0 140 140" className="donut__svg">
          <circle cx="70" cy="70" r={RADIO} fill="none" stroke="var(--surface-2)" strokeWidth="18" />
          {segmentos.map((s) =>
            s.largo > 0 ? (
              <circle
                key={s.r}
                cx="70"
                cy="70"
                r={RADIO}
                fill="none"
                stroke={COLOR_RESULTADO[s.r]}
                strokeWidth="18"
                strokeDasharray={`${s.largo} ${CIRCUNFERENCIA - s.largo}`}
                strokeDashoffset={s.desfase}
                transform="rotate(-90 70 70)"
              />
            ) : null,
          )}
        </svg>
        <div className="donut__centro">
          <strong>{tasaExito}</strong>
          <span>% éxito</span>
        </div>
      </div>
      <ul className="leyenda">
        {orden.map((r) => (
          <li key={r}>
            <span className="leyenda__punto" style={{ background: COLOR_RESULTADO[r] }} />
            {ETIQUETA_RESULTADO[r]}
            <strong>{resultados[r]}</strong>
          </li>
        ))}
      </ul>
    </Marco>
  )
}

export interface Segmento {
  etiqueta: string
  valor: number
  color: string
}

interface PropsDonutGenerico {
  titulo: string
  segmentos: Segmento[]
  /** Número grande del centro y su texto corto, por ejemplo 5 y «problemas». */
  centro: { valor: string | number; texto: string }
}

/** Gráfico circular para cualquier reparto: cada porción lleva su color y su número en la leyenda. */
export function DonutGenerico({ titulo, segmentos, centro }: PropsDonutGenerico) {
  const total = segmentos.reduce((s, x) => s + x.valor, 0)
  let acumulado = 0
  const arcos = segmentos.map((s) => {
    const largo = total === 0 ? 0 : (s.valor / total) * CIRCUNFERENCIA
    const arco = { ...s, largo, desfase: -acumulado }
    acumulado += largo
    return arco
  })
  const descripcion = segmentos.map((s) => `${s.etiqueta}: ${s.valor}`).join('; ')
  return (
    <Marco titulo={titulo} descripcion={`Gráfico circular. ${descripcion}.`}>
      <div className="donut">
        <svg viewBox="0 0 140 140" className="donut__svg">
          <circle cx="70" cy="70" r={RADIO} fill="none" stroke="var(--surface-2)" strokeWidth="18" />
          {arcos.map((a) =>
            a.largo > 0 ? (
              <circle
                key={a.etiqueta}
                cx="70"
                cy="70"
                r={RADIO}
                fill="none"
                stroke={a.color}
                strokeWidth="18"
                strokeDasharray={`${a.largo} ${CIRCUNFERENCIA - a.largo}`}
                strokeDashoffset={a.desfase}
                transform="rotate(-90 70 70)"
              />
            ) : null,
          )}
        </svg>
        <div className="donut__centro">
          <strong>{centro.valor}</strong>
          <span>{centro.texto}</span>
        </div>
      </div>
      <ul className="leyenda">
        {segmentos.map((s) => (
          <li key={s.etiqueta}>
            <span className="leyenda__punto" style={{ background: s.color }} />
            {s.etiqueta}
            <strong>{s.valor}</strong>
          </li>
        ))}
      </ul>
    </Marco>
  )
}

interface PropsBarrasH {
  titulo: string
  filas: { etiqueta: string; valor: number; color?: string }[]
  vacio?: string
}

/** Barras horizontales ordenadas: la etiqueta a la izquierda y el número al final de cada barra. */
export function BarrasHorizontales({ titulo, filas, vacio = 'Sin datos.' }: PropsBarrasH) {
  const maximo = Math.max(1, ...filas.map((f) => f.valor))
  const descripcion = filas.map((f) => `${f.etiqueta}: ${f.valor}`).join('; ')
  return (
    <Marco titulo={titulo} descripcion={`Gráfico de barras. ${descripcion || vacio}`}>
      {filas.length === 0 ? (
        <p className="texto-suave">{vacio}</p>
      ) : (
        <ul className="barras-h">
          {filas.map((f) => (
            <li key={f.etiqueta} className="barra-h">
              <span className="barra-h__etiqueta" title={f.etiqueta}>
                {f.etiqueta}
              </span>
              <span className="barra-h__pista">
                <span className="barra-h__relleno" style={{ width: `${(f.valor / maximo) * 100}%`, background: f.color ?? 'var(--acento, #4f46e5)' }} />
              </span>
              <span className="barra-h__valor">{f.valor}</span>
            </li>
          ))}
        </ul>
      )}
    </Marco>
  )
}

interface PropsColumnas {
  filas: FilaTarea[]
}

export function ColumnasPorTarea({
  filas,
  titulo,
  unidad,
  valor,
  color,
}: PropsColumnas & { titulo: string; unidad: string; valor: (f: FilaTarea) => number; color: string }) {
  const maximo = Math.max(1, ...filas.map(valor))
  const descripcion = filas.map((f) => `${f.tarea.id}: ${valor(f)} ${unidad}`).join('; ')
  return (
    <Marco titulo={titulo} descripcion={`Gráfico de columnas. ${descripcion}.`}>
      <div className="columnas">
        {filas.map((f) => {
          const v = valor(f)
          return (
            <div key={f.tarea.id} className="columna">
              <span className="columna__valor">
                {v}
                <small>{unidad}</small>
              </span>
              <span className="columna__pista">
                <span className="columna__barra" style={{ height: `${Math.max(4, (v / maximo) * 100)}%`, background: color }} />
              </span>
              <span className="columna__etiqueta">{f.tarea.id}</span>
            </div>
          )
        })}
      </div>
    </Marco>
  )
}

function colorSatisfaccion(valor: number): string {
  if (valor >= 4) return 'var(--success)'
  if (valor >= 3) return '#d98a00'
  return 'var(--danger)'
}

export function SatisfaccionPorTarea({ filas }: PropsColumnas) {
  const conDato = filas.filter((f) => f.satisfaccionPromedio !== null)
  const descripcion = conDato.map((f) => `${f.tarea.id}: ${f.satisfaccionPromedio} de 5`).join('; ')
  return (
    <Marco titulo="Satisfacción por tarea" descripcion={`Medidores de 1 a 5. ${descripcion || 'Sin datos de satisfacción.'}`}>
      {conDato.length === 0 ? (
        <p className="texto-suave">Sin datos de satisfacción.</p>
      ) : (
        <ul className="medidores">
          {conDato.map((f) => {
            const v = f.satisfaccionPromedio as number
            return (
              <li key={f.tarea.id} className="medidor">
                <span className="medidor__etiqueta">{f.tarea.id}</span>
                <span className="medidor__pista">
                  <span className="medidor__relleno" style={{ width: `${(v / 5) * 100}%`, background: colorSatisfaccion(v) }} />
                </span>
                <span className="medidor__valor">{v}</span>
              </li>
            )
          })}
        </ul>
      )}
    </Marco>
  )
}
