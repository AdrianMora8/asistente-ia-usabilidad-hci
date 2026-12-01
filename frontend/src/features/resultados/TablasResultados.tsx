import { claseSeveridad, CRITERIOS, ETIQUETA_SEVERIDAD, HEURISTICAS } from '../matrices/datos'
import type { NivelSeveridad } from '../matrices/datos'
import { ETIQUETA_ESTADO_CRITERIO, resumenAccesibilidad, revisionDe } from '../matrices/estado'
import type { EstadoMatrices } from '../matrices/estado'
import { filasTrazabilidad } from '../matrices/seguimiento'

/** Problemas encontrados, del más grave al menos grave. Solo lectura: salen del análisis. */
export function TablaProblemas({ estado }: { estado: EstadoMatrices }) {
  const filas = filasTrazabilidad(estado.heuristica, [])
  return (
    <section className="tarjeta" aria-labelledby="titulo-problemas">
      <h2 id="titulo-problemas">Problemas encontrados ({filas.length})</h2>
      {filas.length === 0 ? (
        <p className="texto-suave">No se encontraron problemas.</p>
      ) : (
        <div className="dashboard__tabla">
          <table>
            <caption className="sr-only">Problemas de usabilidad y accesibilidad encontrados</caption>
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Pantalla</th>
                <th scope="col">Problema</th>
                <th scope="col">Severidad</th>
                <th scope="col">Heurística</th>
                <th scope="col">Evidencia</th>
                <th scope="col">Mejora</th>
              </tr>
            </thead>
            <tbody>
              {filas.map(({ codigo, hallazgo: h }) => (
                <tr key={h.id}>
                  <th scope="row">{codigo}</th>
                  <td>{h.pantalla || '—'}</td>
                  <td>{h.problema}</td>
                  <td>
                    <span className={`chip ${claseSeveridad(h.severidad)}`}>{ETIQUETA_SEVERIDAD[h.severidad as NivelSeveridad]}</span>
                  </td>
                  <td>
                    H{h.heuristica} · {HEURISTICAS.find((x) => x.id === h.heuristica)?.nombre}
                  </td>
                  <td>{h.evidencia || '—'}</td>
                  <td>{h.mejora || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

const CLASE_ESTADO = { cumple: 'chip--baja', parcial: 'chip--media', no_cumple: 'chip--alta', sin_revisar: 'chip--neutro', no_aplica: 'chip--neutro' } as const

/** Los 17 criterios WCAG 2.2 con su estado. Los que no se pueden medir solos quedan «sin revisar». */
export function TablaAccesibilidad({ estado }: { estado: EstadoMatrices }) {
  const cuenta = resumenAccesibilidad(estado)
  return (
    <section className="tarjeta" aria-labelledby="titulo-acc-resultados">
      <h2 id="titulo-acc-resultados">Accesibilidad (WCAG 2.2 AA)</h2>
      <p className="texto-suave">
        Cumple: {cuenta.cumple} · No cumple: {cuenta.no_cumple} · Sin revisar: {cuenta.sin_revisar}. Lo que no se puede
        medir leyendo la página (teclado, foco visible, principios de Gestalt) queda sin revisar.
      </p>
      <div className="dashboard__tabla">
        <table>
          <caption className="sr-only">Criterios de accesibilidad y su estado</caption>
          <thead>
            <tr>
              <th scope="col">Criterio</th>
              <th scope="col">Estado</th>
              <th scope="col">Evidencia</th>
              <th scope="col">Mejora</th>
            </tr>
          </thead>
          <tbody>
            {CRITERIOS.map((c) => {
              const r = revisionDe(estado, c.id)
              return (
                <tr key={c.id}>
                  <th scope="row">
                    {c.codigo} · {c.nombre}
                  </th>
                  <td>
                    <span className={`chip ${CLASE_ESTADO[r.estado]}`}>{ETIQUETA_ESTADO_CRITERIO[r.estado]}</span>
                  </td>
                  <td>{r.evidencia || '—'}</td>
                  <td>{r.mejora || '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}
