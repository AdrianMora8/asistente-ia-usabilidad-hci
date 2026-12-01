import { useState } from 'react'
import { useSesion } from '../../state/useSesion'
import type { Paso } from '../../state/sesion'
import { Boton, BotonIcono, Campo } from '../../components/ui'
import { enfocarPrimerError, propsCampo } from '../../lib/campo'
import {
  hayErrores,
  validarParticipantes,
  validarProyecto,
  validarTareas,
} from '../../lib/validacion'

const PASOS = ['Proyecto', 'Participantes', 'Guion de tareas']

export function WizardConfiguracion() {
  const { estado, dispatch } = useSesion()
  const { paso, sesion } = estado
  const [intento, setIntento] = useState(false)

  const errProyecto = validarProyecto(sesion.proyecto)
  const errParticipantes = validarParticipantes(sesion.participantes)
  const errTareas = validarTareas(sesion.tareas)

  const pasoValido =
    paso === 1
      ? !hayErrores(errProyecto)
      : paso === 2
        ? !errParticipantes.general && !hayErrores(errParticipantes.porId)
        : !errTareas.general && !hayErrores(errTareas.porId) && !hayErrores(errTareas.criterios)

  function avanzar() {
    if (!pasoValido) {
      setIntento(true)
      enfocarPrimerError()
      return
    }
    setIntento(false)
    if (paso < 3) dispatch({ tipo: 'IR_A_PASO', paso: (paso + 1) as Paso })
    else dispatch({ tipo: 'IR_A_FASE', fase: 'ejecucion' })
  }

  function retroceder() {
    setIntento(false)
    if (paso > 1) dispatch({ tipo: 'IR_A_PASO', paso: (paso - 1) as Paso })
  }

  const p = sesion.proyecto
  const e = intento ? errProyecto : {}

  return (
    <section className="tarjeta wizard" aria-labelledby="titulo-wizard">
      <ol className="pasos" aria-label="Pasos de la configuración">
        {PASOS.map((nombre, i) => (
          <li
            key={nombre}
            className={`pasos__item${paso === i + 1 ? ' pasos__item--activo' : ''}${paso > i + 1 ? ' pasos__item--hecho' : ''}`}
            aria-current={paso === i + 1 ? 'step' : undefined}
          >
            <span className="pasos__numero">{i + 1}</span>
            {nombre}
          </li>
        ))}
      </ol>

      {paso === 1 && (
        <div className="wizard__cuerpo">
          <h2 id="titulo-wizard">Datos del proyecto</h2>
          <div className="rejilla rejilla--2">
            <div className="rejilla--completa">
              <Campo id="nombre" etiqueta="Nombre del proyecto" error={e.nombre}>
                <input
                  {...propsCampo('nombre', e.nombre)}
                  value={p.nombre}
                  onChange={(ev) =>
                    dispatch({ tipo: 'ACTUALIZAR_PROYECTO', cambios: { nombre: ev.target.value } })
                  }
                />
              </Campo>
            </div>
            <div className="rejilla--completa">
              <Campo
                id="objetivo"
                etiqueta="Objetivo de la evaluación"
                error={e.objetivo}
                ayuda="La pregunta que la evaluación debe responder."
              >
                <textarea
                  {...propsCampo('objetivo', e.objetivo)}
                  rows={2}
                  value={p.objetivo}
                  onChange={(ev) =>
                    dispatch({ tipo: 'ACTUALIZAR_PROYECTO', cambios: { objetivo: ev.target.value } })
                  }
                />
              </Campo>
            </div>
            <div className="rejilla--completa">
              <Campo
                id="alcance"
                etiqueta="Alcance"
                error={e.alcance}
                ayuda="Qué pantallas o funciones se evalúan y cuáles quedan fuera."
              >
                <textarea
                  {...propsCampo('alcance', e.alcance)}
                  rows={2}
                  value={p.alcance}
                  onChange={(ev) =>
                    dispatch({ tipo: 'ACTUALIZAR_PROYECTO', cambios: { alcance: ev.target.value } })
                  }
                />
              </Campo>
            </div>
            <Campo id="fecha" etiqueta="Fecha de inicio" error={e.fechaInicio}>
              <input
                {...propsCampo('fecha', e.fechaInicio)}
                type="date"
                value={p.fechaInicio}
                onChange={(ev) =>
                  dispatch({ tipo: 'ACTUALIZAR_PROYECTO', cambios: { fechaInicio: ev.target.value } })
                }
              />
            </Campo>
            <Campo id="po" etiqueta="Product Owner" error={e.productOwner}>
              <input
                {...propsCampo('po', e.productOwner)}
                value={p.productOwner}
                onChange={(ev) =>
                  dispatch({ tipo: 'ACTUALIZAR_PROYECTO', cambios: { productOwner: ev.target.value } })
                }
              />
            </Campo>
            <Campo id="sm" etiqueta="Scrum Master" error={e.scrumMaster}>
              <input
                {...propsCampo('sm', e.scrumMaster)}
                value={p.scrumMaster}
                onChange={(ev) =>
                  dispatch({ tipo: 'ACTUALIZAR_PROYECTO', cambios: { scrumMaster: ev.target.value } })
                }
              />
            </Campo>
          </div>
        </div>
      )}

      {paso === 2 && (
        <div className="wizard__cuerpo">
          <h2 id="titulo-wizard">Participantes</h2>
          {intento && errParticipantes.general ? (
            <p className="campo__error" role="alert">
              {errParticipantes.general}
            </p>
          ) : null}
          <ul className="lista-editable">
            {sesion.participantes.map((part) => {
              const error = intento ? errParticipantes.porId[part.id] : undefined
              return (
                <li key={part.id} className="fila-editable">
                  <span className="fila-editable__id">{part.id}</span>
                  <Campo id={`perfil-${part.id}`} etiqueta={`Perfil de ${part.id}`} error={error}>
                    <input
                      {...propsCampo(`perfil-${part.id}`, error)}
                      value={part.perfil}
                      placeholder="Ej. Estudiante de 3er nivel"
                      onChange={(ev) =>
                        dispatch({
                          tipo: 'ACTUALIZAR_PARTICIPANTE',
                          id: part.id,
                          perfil: ev.target.value,
                        })
                      }
                    />
                  </Campo>
                  <BotonIcono
                    icono="papelera"
                    ayuda="Eliminar"
                    peligro
                    onClick={() => dispatch({ tipo: 'ELIMINAR_PARTICIPANTE', id: part.id })}
                    etiqueta={`Eliminar ${part.id}`}
                  />
                </li>
              )
            })}
          </ul>
          <Boton onClick={() => dispatch({ tipo: 'AGREGAR_PARTICIPANTE' })}>+ Agregar participante</Boton>
        </div>
      )}

      {paso === 3 && (
        <div className="wizard__cuerpo">
          <h2 id="titulo-wizard">Guion de tareas</h2>
          {intento && errTareas.general ? (
            <p className="campo__error" role="alert">
              {errTareas.general}
            </p>
          ) : null}
          <ul className="lista-editable">
            {sesion.tareas.map((tarea) => {
              const error = intento ? errTareas.porId[tarea.id] : undefined
              const errorExito = intento ? errTareas.criterios[tarea.id] : undefined
              return (
                <li key={tarea.id} className="fila-editable">
                  <span className="fila-editable__id">{tarea.id}</span>
                  <div className="fila-editable__campos">
                    <Campo id={`tarea-${tarea.id}`} etiqueta={`Descripción de ${tarea.id}`} error={error}>
                      <input
                        {...propsCampo(`tarea-${tarea.id}`, error)}
                        value={tarea.descripcion}
                        placeholder="Ej. Encontrar el porcentaje de asistencia"
                        onChange={(ev) =>
                          dispatch({
                            tipo: 'ACTUALIZAR_TAREA',
                            id: tarea.id,
                            descripcion: ev.target.value,
                          })
                        }
                      />
                    </Campo>
                    <Campo id={`exito-${tarea.id}`} etiqueta={`Criterio de éxito de ${tarea.id}`} error={errorExito}>
                      <input
                        {...propsCampo(`exito-${tarea.id}`, errorExito)}
                        value={tarea.criterioExito}
                        placeholder="Ej. Lo encuentra sin ayuda en menos de 30 segundos"
                        onChange={(ev) =>
                          dispatch({
                            tipo: 'ACTUALIZAR_TAREA',
                            id: tarea.id,
                            criterioExito: ev.target.value,
                          })
                        }
                      />
                    </Campo>
                  </div>
                  <BotonIcono
                    icono="papelera"
                    ayuda="Eliminar"
                    peligro
                    onClick={() => dispatch({ tipo: 'ELIMINAR_TAREA', id: tarea.id })}
                    etiqueta={`Eliminar ${tarea.id}`}
                  />
                </li>
              )
            })}
          </ul>
          <Boton onClick={() => dispatch({ tipo: 'AGREGAR_TAREA' })}>+ Agregar tarea</Boton>
        </div>
      )}

      <footer className="wizard__pie">
        <Boton onClick={retroceder} disabled={paso === 1}>
          Atrás
        </Boton>
        <Boton variante="primario" onClick={avanzar}>
          {paso === 3 ? 'Comenzar ejecución' : 'Siguiente'}
        </Boton>
      </footer>
    </section>
  )
}
