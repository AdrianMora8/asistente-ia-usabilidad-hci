import { useMemo } from 'react'
import { PropuestaInterfaz } from '../matrices/PropuestaInterfaz'
import { Trazabilidad } from '../matrices/Trazabilidad'
import type { AccionMatrices, EstadoMatrices } from '../matrices/estado'
import { filasTrazabilidad } from '../matrices/seguimiento'
import { BacklogHallazgos } from './BacklogHallazgos'
import { Exportar } from './Exportar'
import { TablaAccesibilidad, TablaProblemas } from './TablasResultados'

export type Pestana = 'problemas' | 'accesibilidad' | 'propuesta' | 'backlog' | 'trazabilidad' | 'exportar'

const PESTANAS: { id: Pestana; etiqueta: string }[] = [
  { id: 'problemas', etiqueta: 'Problemas' },
  { id: 'accesibilidad', etiqueta: 'Accesibilidad' },
  { id: 'propuesta', etiqueta: 'Propuesta de interfaz' },
  { id: 'backlog', etiqueta: 'Backlog' },
  { id: 'trazabilidad', etiqueta: 'Trazabilidad' },
  { id: 'exportar', etiqueta: 'Exportar' },
]

interface Props {
  estado: EstadoMatrices
  dispatch: (accion: AccionMatrices) => void
  pestana: Pestana
  onPestana: (pestana: Pestana) => void
}

/** Todo lo que salió del análisis, en una sola pantalla con pestañas. */
export function Resultados({ estado, dispatch, pestana, onPestana }: Props) {
  const filas = useMemo(() => filasTrazabilidad(estado.heuristica, []), [estado.heuristica])
  const graves = filas.filter((f) => f.hallazgo.severidad >= 3).length
  const historias = (estado.backlog ?? []).filter((i) => i.decision !== 'descartada').length

  return (
    <section className="modulo" aria-labelledby="titulo-resultados">
      <div className="ejecucion__barra">
        <div>
          <h2 id="titulo-resultados" className="ejecucion__proyecto">
            Resultados: {estado.sistema.nombre.trim() || 'sistema evaluado'}
          </h2>
          {estado.sistema.url.trim() ? <p className="texto-suave">{estado.sistema.url.trim()}</p> : null}
          {estado.ejemplo ? (
            <p className="aviso aviso--demo" role="note">
              <strong>Ejemplo cargado.</strong> Los datos son de demostración, no una evaluación propia.
            </p>
          ) : null}
        </div>
      </div>

      <dl className="dashboard__kpis">
        <div className="kpi-tarjeta kpi-tarjeta--exito">
          <dt>Pantallas analizadas</dt>
          <dd>{estado.pantallas?.length ?? 0}</dd>
        </div>
        <div className="kpi-tarjeta kpi-tarjeta--tiempo">
          <dt>Problemas</dt>
          <dd>{filas.length}</dd>
        </div>
        <div className="kpi-tarjeta kpi-tarjeta--errores">
          <dt>Graves (3 o más)</dt>
          <dd>{graves}</dd>
        </div>
        <div className="kpi-tarjeta kpi-tarjeta--satisfaccion">
          <dt>Historias en el backlog</dt>
          <dd>{historias}</dd>
        </div>
      </dl>

      <div className="pestanas" role="group" aria-label="Resultados">
        {PESTANAS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`pestanas__item${pestana === p.id ? ' pestanas__item--activa' : ''}`}
            aria-pressed={pestana === p.id}
            onClick={() => onPestana(p.id)}
          >
            {p.etiqueta}
          </button>
        ))}
      </div>

      {pestana === 'problemas' && <TablaProblemas estado={estado} />}
      {pestana === 'accesibilidad' && <TablaAccesibilidad estado={estado} />}
      {pestana === 'propuesta' && <PropuestaInterfaz estado={estado} dispatch={dispatch} />}
      {pestana === 'backlog' && <BacklogHallazgos estado={estado} dispatch={dispatch} />}
      {pestana === 'trazabilidad' && <Trazabilidad estado={estado} dispatch={dispatch} />}
      {pestana === 'exportar' && <Exportar estado={estado} />}
    </section>
  )
}
