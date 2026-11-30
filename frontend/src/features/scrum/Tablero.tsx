import { useState } from 'react'
import { Boton, Campo } from '../../components/ui'
import { enfocarPrimerError } from '../../lib/campo'
import { formatearFechaISO } from '../export/formato'
import { EQUIPO } from './datos'
import { estadoVecino, progresoSprint, siguienteIdTarea } from './estado'
import type { AccionScrum } from './estado'
import { ESTADOS_TAREA, ETIQUETA_ESTADO_SPRINT, ETIQUETA_ESTADO_TAREA } from './tipos'
import type { EstadoScrum, TareaScrum } from './tipos'

interface Props {
  estado: EstadoScrum
  dispatch: (accion: AccionScrum) => void
}

function textoFechas(inicio: string, fin: string): string {
  return inicio === fin
    ? formatearFechaISO(inicio)
    : `${formatearFechaISO(inicio)} al ${formatearFechaISO(fin)}`
}

function enSprintActivo(estado: EstadoScrum): string {
  return (estado.sprints.find((s) => s.estado === 'en_curso') ?? estado.sprints[0]).id
}

export function Tablero({ estado, dispatch }: Props) {
  const [sprintId, setSprintId] = useState(() => enSprintActivo(estado))
  const [titulo, setTitulo] = useState('')
  const [historiaId, setHistoriaId] = useState('')
  const [responsable, setResponsable] = useState('')
  const [intento, setIntento] = useState(false)

  const sprint = estado.sprints.find((s) => s.id === sprintId) ?? estado.sprints[0]
  const tareas = estado.tareas.filter((t) => t.sprintId === sprint.id)
  const progreso = progresoSprint(estado.tareas, sprint.id)
  const errorTitulo = intento && (titulo.trim().length < 5 || titulo.trim().length > 150)
  const errorHistoria = intento && historiaId === ''

  function codigoDe(t: TareaScrum): string {
    return estado.historias.find((h) => h.id === t.historiaId)?.codigo ?? t.historiaId
  }

  function agregar() {
    setIntento(true)
    if (titulo.trim().length < 5 || titulo.trim().length > 150 || historiaId === '') {
      enfocarPrimerError()
      return
    }
    dispatch({
      tipo: 'TAREA_AGREGAR',
      tarea: {
        id: siguienteIdTarea(estado.tareas),
        historiaId,
        sprintId: sprint.id,
        titulo: titulo.trim(),
        responsable,
        estado: 'pendiente',
      },
    })
    setTitulo('')
    setIntento(false)
  }

  return (
    <div className="scrum__bloque">
      <section className="tarjeta" aria-labelledby="titulo-sprint">
        <h2 id="titulo-sprint">Sprint board</h2>
        <Campo id="sel-sprint" etiqueta="Sprint">
          <select id="sel-sprint" value={sprint.id} onChange={(e) => setSprintId(e.target.value)}>
            {estado.sprints.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nombre} · {textoFechas(s.inicio, s.fin)}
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
          {progreso.terminadas} de {progreso.total} tareas terminadas ({progreso.porcentaje} %)
        </p>
        <progress
          max={100}
          value={progreso.porcentaje}
          aria-label={`Avance del ${sprint.nombre}`}
          className="scrum__progreso"
        />
      </section>

      <div className="tablero" aria-label={`Tablero del ${sprint.nombre}`}>
        {ESTADOS_TAREA.map((columna) => {
          const enColumna = tareas.filter((t) => t.estado === columna)
          return (
            <section key={columna} className={`tablero__columna tablero__columna--${columna}`} aria-label={ETIQUETA_ESTADO_TAREA[columna]}>
              <h3>
                {ETIQUETA_ESTADO_TAREA[columna]} <span className="chip chip--neutro">{enColumna.length}</span>
              </h3>
              {enColumna.length === 0 ? <p className="texto-suave">Sin tareas</p> : null}
              <ul className="tablero__lista">
                {enColumna.map((t) => {
                  const anterior = estadoVecino(t.estado, -1)
                  const siguiente = estadoVecino(t.estado, 1)
                  return (
                    <li key={t.id} className="tarjeta-tarea">
                      <p className="tarjeta-tarea__titulo">{t.titulo}</p>
                      <p className="texto-suave">
                        {codigoDe(t)} · {t.responsable || 'Sin asignar'}
                      </p>
                      <div className="scrum__acciones">
                        {anterior ? (
                          <Boton
                            aria-label={`Mover "${t.titulo}" a ${ETIQUETA_ESTADO_TAREA[anterior]}`}
                            onClick={() => dispatch({ tipo: 'TAREA_MOVER', id: t.id, estado: anterior })}
                          >
                            ←
                          </Boton>
                        ) : null}
                        {siguiente ? (
                          <Boton
                            aria-label={`Mover "${t.titulo}" a ${ETIQUETA_ESTADO_TAREA[siguiente]}`}
                            onClick={() => dispatch({ tipo: 'TAREA_MOVER', id: t.id, estado: siguiente })}
                          >
                            →
                          </Boton>
                        ) : null}
                        <Boton
                          aria-label={`Eliminar la tarea "${t.titulo}"`}
                          onClick={() => {
                            if (window.confirm('¿Eliminar esta tarea?')) {
                              dispatch({ tipo: 'TAREA_ELIMINAR', id: t.id })
                            }
                          }}
                        >
                          Eliminar
                        </Boton>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>

      <section className="tarjeta" aria-labelledby="titulo-nueva-tarea">
        <h2 id="titulo-nueva-tarea">Nueva tarea en {sprint.nombre}</h2>
        <Campo
          id="tarea-titulo"
          etiqueta="Tarea"
          error={errorTitulo ? 'Describe la tarea (entre 5 y 150 caracteres).' : undefined}
        >
          <input
            id="tarea-titulo"
            value={titulo}
            aria-invalid={errorTitulo ? true : undefined}
            onChange={(e) => setTitulo(e.target.value)}
          />
        </Campo>
        <div className="rejilla rejilla--2">
          <Campo
            id="tarea-historia"
            etiqueta="Historia de usuario"
            error={errorHistoria ? 'Selecciona la historia a la que pertenece.' : undefined}
          >
            <select
              id="tarea-historia"
              value={historiaId}
              aria-invalid={errorHistoria ? true : undefined}
              onChange={(e) => setHistoriaId(e.target.value)}
            >
              <option value="">Selecciona…</option>
              {estado.historias.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.codigo} — {h.titulo}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="tarea-responsable" etiqueta="Responsable">
            <select id="tarea-responsable" value={responsable} onChange={(e) => setResponsable(e.target.value)}>
              <option value="">Sin asignar</option>
              {EQUIPO.map((nombre) => (
                <option key={nombre} value={nombre}>
                  {nombre}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        <Boton variante="primario" onClick={agregar}>
          Agregar tarea
        </Boton>
      </section>
    </div>
  )
}
