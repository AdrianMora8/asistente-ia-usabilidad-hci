import { useState } from 'react'
import { Boton, Campo } from '../../components/ui'
import { formatearFechaISO } from '../export/formato'
import { PLAN_ORIGINAL } from './datos'
import { resumenRevision } from './estado'
import type { AccionScrum, EstadoHistoriaEnSprint } from './estado'
import { ETIQUETA_ESTADO_SPRINT } from './tipos'
import type { EstadoScrum } from './tipos'

interface Props {
  estado: EstadoScrum
  dispatch: (accion: AccionScrum) => void
}

const ETIQUETA_HISTORIA: Record<EstadoHistoriaEnSprint, string> = {
  entregada: 'Entregada',
  en_curso: 'En curso',
  pendiente: 'Pendiente',
}

function fechas(inicio: string, fin: string): string {
  return inicio === fin ? formatearFechaISO(inicio) : `${formatearFechaISO(inicio)} al ${formatearFechaISO(fin)}`
}

function FormularioNotas({ estado, dispatch, sprintId }: Props & { sprintId: string }) {
  const guardadas = estado.revisiones.find((r) => r.sprintId === sprintId)?.notas ?? ''
  const [notas, setNotas] = useState(guardadas)
  const [guardado, setGuardado] = useState(false)

  return (
    <>
      <Campo
        id="rev-notas"
        etiqueta="Resultado de la revisión"
        ayuda="Qué se demostró, qué comentó el Product Owner y qué decisiones se tomaron."
      >
        <textarea
          id="rev-notas"
          rows={4}
          value={notas}
          onChange={(e) => {
            setNotas(e.target.value)
            setGuardado(false)
          }}
        />
      </Campo>
      <div className="scrum__acciones">
        <Boton
          variante="primario"
          onClick={() => {
            dispatch({ tipo: 'REVISION_GUARDAR', revision: { sprintId, notas: notas.trim() } })
            setGuardado(true)
          }}
        >
          Guardar revisión
        </Boton>
        <span role="status" aria-live="polite" className="texto-suave">
          {guardado ? 'Revisión guardada.' : ''}
        </span>
      </div>
    </>
  )
}

export function RevisionSprint({ estado, dispatch }: Props) {
  const [sprintId, setSprintId] = useState(
    () => (estado.sprints.find((s) => s.estado === 'en_curso') ?? estado.sprints[0]).id,
  )
  const [nota, setNota] = useState(estado.notaCronograma)
  const [notaGuardada, setNotaGuardada] = useState(false)

  const sprint = estado.sprints.find((s) => s.id === sprintId) ?? estado.sprints[0]
  const r = resumenRevision(estado, sprint.id)
  const deGit = estado.sprints.filter((s) => s.origenFechas === 'git')
  const planificados = estado.sprints.filter((s) => s.origenFechas === 'planificado')

  return (
    <div className="scrum__bloque">
      <section className="tarjeta" aria-labelledby="titulo-revision">
        <h2 id="titulo-revision">Revisión del sprint</h2>
        <Campo id="rev-sprint" etiqueta="Sprint">
          <select id="rev-sprint" value={sprint.id} onChange={(e) => setSprintId(e.target.value)}>
            {estado.sprints.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre} · {fechas(s.inicio, s.fin)}
              </option>
            ))}
          </select>
        </Campo>
        <p>
          <strong>Objetivo:</strong> {sprint.objetivo}
        </p>
        <p className="texto-suave">
          <span className="chip chip--neutro">{ETIQUETA_ESTADO_SPRINT[sprint.estado]}</span>{' '}
          <span className="chip chip--neutro">
            {sprint.origenFechas === 'git' ? 'Fechas de los commits de Git' : 'Fechas planificadas'}
          </span>
        </p>
        <p role="status" aria-live="polite">
          <strong>
            {r.progreso.terminadas} de {r.progreso.total} tareas terminadas ({r.progreso.porcentaje} %)
          </strong>
        </p>

        <h3 className="bloque__subtitulo">Historias trabajadas en el sprint</h3>
        {r.historias.length === 0 ? (
          <p className="texto-suave">Este sprint no tiene tareas registradas.</p>
        ) : (
          <div className="dashboard__tabla">
            <table>
              <thead>
                <tr>
                  <th scope="col">Historia</th>
                  <th scope="col">Tareas terminadas</th>
                  <th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {r.historias.map((f) => (
                  <tr key={f.historia.id}>
                    <th scope="row">
                      {f.historia.codigo} — {f.historia.titulo}
                    </th>
                    <td>
                      {f.terminadas} de {f.total}
                    </td>
                    <td>{ETIQUETA_HISTORIA[f.estado]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="dashboard__rejilla">
          <div>
            <h3 className="bloque__subtitulo">Entregado ({r.entregadas.length})</h3>
            {r.entregadas.length === 0 ? (
              <p className="texto-suave">Nada entregado todavía.</p>
            ) : (
              <ul>
                {r.entregadas.map((t) => (
                  <li key={t.id}>
                    {t.titulo} <span className="texto-suave">· {t.responsable || 'Sin asignar'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="bloque__subtitulo">Pendiente ({r.pendientes.length})</h3>
            {r.pendientes.length === 0 ? (
              <p className="texto-suave">No quedó nada pendiente.</p>
            ) : (
              <ul>
                {r.pendientes.map((t) => (
                  <li key={t.id}>
                    {t.titulo} <span className="texto-suave">· {t.responsable || 'Sin asignar'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <FormularioNotas key={sprint.id} estado={estado} dispatch={dispatch} sprintId={sprint.id} />
      </section>

      <section className="tarjeta" aria-labelledby="titulo-cronograma">
        <h2 id="titulo-cronograma">Cronograma: plan original y trabajo realizado</h2>
        <p className="texto-suave">
          La guía del proyecto integrador propone 4 sprints entre las semanas 10 y 16 del plan académico. Así se compara
          con lo que se registró.
        </p>

        <h3 className="bloque__subtitulo">Plan de la guía</h3>
        <div className="dashboard__tabla">
          <table>
            <thead>
              <tr>
                <th scope="col">Sprint</th>
                <th scope="col">Semanas</th>
                <th scope="col">Fechas</th>
                <th scope="col">Enfoque</th>
              </tr>
            </thead>
            <tbody>
              {PLAN_ORIGINAL.map((p) => (
                <tr key={p.sprint}>
                  <th scope="row">{p.sprint}</th>
                  <td>{p.semanas}</td>
                  <td>{p.fechas}</td>
                  <td>{p.foco}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="bloque__subtitulo">Registrado por el equipo</h3>
        <div className="dashboard__tabla">
          <table>
            <thead>
              <tr>
                <th scope="col">Sprint</th>
                <th scope="col">Fechas</th>
                <th scope="col">Origen de las fechas</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {estado.sprints.map((s) => (
                <tr key={s.id}>
                  <th scope="row">{s.nombre}</th>
                  <td>{fechas(s.inicio, s.fin)}</td>
                  <td>{s.origenFechas === 'git' ? 'Commits de Git' : 'Planificadas'}</td>
                  <td>{ETIQUETA_ESTADO_SPRINT[s.estado]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="bloque__subtitulo">Qué muestran los datos</h3>
        <ul>
          <li>
            El plan de la guía tiene {PLAN_ORIGINAL.length} sprints; el equipo registró {estado.sprints.length}.
          </li>
          {deGit.length > 0 ? (
            <li>
              Los sprints {deGit.map((s) => s.nombre.replace('Sprint ', '')).join(', ')} se reconstruyeron con las fechas
              de los commits ({fechas(deGit[0].inicio, deGit[deGit.length - 1].fin)}), anteriores a la semana 10 del
              plan.
            </li>
          ) : null}
          {planificados.length > 0 ? (
            <li>
              Los sprints {planificados.map((s) => s.nombre.replace('Sprint ', '')).join(' y ')} se planificaron hacia
              adelante ({fechas(planificados[0].inicio, planificados[planificados.length - 1].fin)}).
            </li>
          ) : null}
        </ul>

        <Campo
          id="cron-nota"
          etiqueta="Explicación del equipo sobre los cambios"
          ayuda="Por qué se ajustó el cronograma y qué resultados tuvo."
        >
          <textarea
            id="cron-nota"
            rows={4}
            value={nota}
            onChange={(e) => {
              setNota(e.target.value)
              setNotaGuardada(false)
            }}
          />
        </Campo>
        <div className="scrum__acciones">
          <Boton
            variante="primario"
            onClick={() => {
              dispatch({ tipo: 'CRONOGRAMA_GUARDAR', nota: nota.trim() })
              setNotaGuardada(true)
            }}
          >
            Guardar explicación
          </Boton>
          <span role="status" aria-live="polite" className="texto-suave">
            {notaGuardada ? 'Explicación guardada.' : ''}
          </span>
        </div>
      </section>
    </div>
  )
}
