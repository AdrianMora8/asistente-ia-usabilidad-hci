import { CRITERIOS } from './datos'
import type { Criterio } from './datos'
import { ETIQUETA_ESTADO_CRITERIO, resumenAccesibilidad, revisionDe } from './estado'
import type { AccionMatrices, EstadoCriterio, EstadoMatrices } from './estado'

interface Props {
  estado: EstadoMatrices
  dispatch: (accion: AccionMatrices) => void
}

const PRINCIPIOS: Criterio['principio'][] = ['Perceptible', 'Operable', 'Comprensible', 'Robusto']

export function MatrizAccesibilidad({ estado, dispatch }: Props) {
  const cuenta = resumenAccesibilidad(estado)
  const revisados = CRITERIOS.length - cuenta.sin_revisar

  return (
    <div className="modulo__bloque">
      <section className="tarjeta" aria-labelledby="titulo-accesibilidad">
        <h2 id="titulo-accesibilidad">Accesibilidad e inspección por estándares (WCAG 2.2 AA)</h2>
        <p className="texto-suave">
          Revisa cada criterio de los principios perceptible, operable, comprensible y robusto. Anota la evidencia y, si no
          se cumple, la mejora.
        </p>
        <dl className="dashboard__kpis">
          <div className="kpi-tarjeta kpi-tarjeta--exito">
            <dt>Cumple</dt>
            <dd>{cuenta.cumple}</dd>
          </div>
          <div className="kpi-tarjeta kpi-tarjeta--tiempo">
            <dt>Cumple parcialmente</dt>
            <dd>{cuenta.parcial}</dd>
          </div>
          <div className="kpi-tarjeta kpi-tarjeta--errores">
            <dt>No cumple</dt>
            <dd>{cuenta.no_cumple}</dd>
          </div>
          <div className="kpi-tarjeta kpi-tarjeta--satisfaccion">
            <dt>Revisados</dt>
            <dd>
              {revisados} de {CRITERIOS.length}
            </dd>
          </div>
        </dl>
      </section>

      {PRINCIPIOS.map((principio) => (
        <section key={principio} className="tarjeta" aria-labelledby={`acc-${principio}`}>
          <h2 id={`acc-${principio}`}>{principio}</h2>
          <div className="dashboard__tabla">
            <table className="matriz-acc">
              <thead>
                <tr>
                  <th scope="col">Criterio</th>
                  <th scope="col">Estado</th>
                  <th scope="col">Evidencia</th>
                  <th scope="col">Mejora</th>
                </tr>
              </thead>
              <tbody>
                {CRITERIOS.filter((c) => c.principio === principio).map((c) => {
                  const r = revisionDe(estado, c.id)
                  const cambiar = (cambios: Partial<typeof r>) =>
                    dispatch({ tipo: 'CRITERIO_GUARDAR', id: c.id, revision: { ...r, ...cambios } })
                  return (
                    <tr key={c.id}>
                      <th scope="row">
                        {c.codigo} · {c.nombre}
                      </th>
                      <td>
                        <select
                          aria-label={`Estado del criterio ${c.codigo}`}
                          value={r.estado}
                          onChange={(e) => cambiar({ estado: e.target.value as EstadoCriterio })}
                        >
                          {(Object.keys(ETIQUETA_ESTADO_CRITERIO) as EstadoCriterio[]).map((e) => (
                            <option key={e} value={e}>
                              {ETIQUETA_ESTADO_CRITERIO[e]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          aria-label={`Evidencia del criterio ${c.codigo}`}
                          value={r.evidencia}
                          maxLength={200}
                          onChange={(e) => cambiar({ evidencia: e.target.value })}
                        />
                      </td>
                      <td>
                        <input
                          aria-label={`Mejora para el criterio ${c.codigo}`}
                          value={r.mejora}
                          maxLength={400}
                          onChange={(e) => cambiar({ mejora: e.target.value })}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  )
}
