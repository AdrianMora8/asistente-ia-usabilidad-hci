import { useMemo, useState } from 'react'
import { Campo } from '../../components/ui'
import { useSesion } from '../../state/useSesion'
import { claseSeveridad, ETIQUETA_SEVERIDAD, HEURISTICAS } from './datos'
import type { NivelSeveridad } from './datos'
import { ETIQUETA_SEGUIMIENTO } from './estado'
import type { AccionMatrices, EstadoMatrices, EstadoSeguimiento, HallazgoHeuristico } from './estado'
import { filasTrazabilidad } from './seguimiento'

interface Props {
  estado: EstadoMatrices
  dispatch: (accion: AccionMatrices) => void
}

const ESTADOS = Object.keys(ETIQUETA_SEGUIMIENTO) as EstadoSeguimiento[]

export function Trazabilidad({ estado, dispatch }: Props) {
  const { estado: sesionEstado } = useSesion()
  const { observaciones } = sesionEstado.sesion
  const esDemo = sesionEstado.sesion.demo === true
  const [filtro, setFiltro] = useState<'' | EstadoSeguimiento>('')

  const filas = useMemo(() => filasTrazabilidad(estado.heuristica, observaciones), [estado.heuristica, observaciones])
  // Una mejora solo cuenta como validada si hay pruebas reales de la versión final que la respaldan.
  const hayVersionFinal = !esDemo && observaciones.some((o) => o.version === 'final')
  const visibles = filas.filter((f) => !filtro || f.seguimiento === filtro)

  function guardar(h: HallazgoHeuristico, seguimiento: EstadoSeguimiento, referencia: string) {
    dispatch({ tipo: 'SEGUIMIENTO_GUARDAR', id: h.id, seguimiento, referencia })
  }

  return (
    <div className="modulo__bloque">
      <section className="tarjeta" aria-labelledby="titulo-trazabilidad">
        <h2 id="titulo-trazabilidad">Matriz de trazabilidad</h2>
        <p className="texto-suave">
          Hallazgo → historia de usuario → mejora → validación. Anota dónde se corrigió (issue o commit) y el estado de
          cada mejora. Una mejora solo se puede marcar como <strong>validada</strong> si registraste observaciones de la
          versión final que la respaldan (módulo Evaluación SUS).
        </p>
        {!hayVersionFinal ? (
          <p className="aviso" role="note">
            Aún no hay observaciones reales de la versión final, así que ninguna mejora puede quedar como validada.
          </p>
        ) : null}

        {filas.length === 0 ? (
          <p className="texto-suave">
            Aún no hay hallazgos. Analiza una página o registra problemas en la matriz heurística para verlos aquí.
          </p>
        ) : (
          <>
            <div className="rejilla rejilla--2">
              <Campo id="traz-filtro" etiqueta="Filtrar por estado">
                <select id="traz-filtro" value={filtro} onChange={(e) => setFiltro(e.target.value as '' | EstadoSeguimiento)}>
                  <option value="">Todos</option>
                  {ESTADOS.map((e) => (
                    <option key={e} value={e}>
                      {ETIQUETA_SEGUIMIENTO[e]}
                    </option>
                  ))}
                </select>
              </Campo>
            </div>
            <div className="dashboard__tabla">
              <table>
                <caption className="sr-only">Trazabilidad entre hallazgos, historias, mejoras y validación</caption>
                <thead>
                  <tr>
                    <th scope="col">Hallazgo</th>
                    <th scope="col">Severidad</th>
                    <th scope="col">Historia de usuario</th>
                    <th scope="col">Mejora propuesta</th>
                    <th scope="col">Referencia</th>
                    <th scope="col">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((f) => (
                    <tr key={f.hallazgo.id}>
                      <th scope="row">
                        {f.codigo}
                        <div>{f.hallazgo.problema}</div>
                        <div className="texto-suave">
                          H{f.hallazgo.heuristica} · {HEURISTICAS.find((x) => x.id === f.hallazgo.heuristica)?.nombre}
                          {f.hallazgo.pantalla ? ` · ${f.hallazgo.pantalla}` : ''}
                        </div>
                      </th>
                      <td>
                        <span className={`chip ${claseSeveridad(f.hallazgo.severidad)}`}>
                          {ETIQUETA_SEVERIDAD[f.hallazgo.severidad as NivelSeveridad]}
                        </span>
                      </td>
                      <td>{f.historia ?? <span className="texto-suave">Sin historia vinculada</span>}</td>
                      <td>{f.hallazgo.mejora || <span className="texto-suave">Pendiente</span>}</td>
                      <td>
                        <input
                          aria-label={`Referencia de ${f.codigo}`}
                          type="text"
                          maxLength={200}
                          placeholder="Issue, commit o enlace"
                          value={f.hallazgo.referencia ?? ''}
                          onChange={(e) => guardar(f.hallazgo, f.seguimiento, e.target.value)}
                        />
                      </td>
                      <td>
                        <select
                          aria-label={`Estado de ${f.codigo}`}
                          value={f.seguimiento}
                          onChange={(e) => guardar(f.hallazgo, e.target.value as EstadoSeguimiento, f.hallazgo.referencia ?? '')}
                        >
                          {ESTADOS.map((e) => (
                            <option key={e} value={e} disabled={e === 'validado' && !hayVersionFinal && f.seguimiento !== 'validado'}>
                              {ETIQUETA_SEGUIMIENTO[e]}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  )
}
