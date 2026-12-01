import { hayErrores, validarParticipantes, validarProyecto, validarTareas } from '../lib/validacion'
import { useSesion } from '../state/useSesion'
import { Icono } from './Iconos'

/** Indicador de fase que además navega: Configuración siempre; Ejecución cuando el plan está completo. */
export function Fases() {
  const { estado, dispatch } = useSesion()
  const { sesion, fase } = estado

  const participantes = validarParticipantes(sesion.participantes)
  const tareas = validarTareas(sesion.tareas)
  const planCompleto =
    !hayErrores(validarProyecto(sesion.proyecto)) &&
    !participantes.general &&
    !hayErrores(participantes.porId) &&
    !tareas.general &&
    !hayErrores(tareas.porId) &&
    !hayErrores(tareas.criterios)

  return (
    <nav className="fases" aria-label="Fase del proyecto">
      <ol className="fases__lista">
        <li>
          <button
            type="button"
            className={`fases__boton${fase === 'configuracion' ? ' fases__boton--activa' : ''}`}
            aria-current={fase === 'configuracion' ? 'step' : undefined}
            onClick={() => dispatch({ tipo: 'IR_A_FASE', fase: 'configuracion' })}
          >
            <span className="fases__numero">
              {fase === 'ejecucion' && planCompleto ? <Icono nombre="check" tamano={16} /> : '1'}
            </span>
            Configuración
          </button>
        </li>
        <li className="fases__union" aria-hidden="true" />
        <li>
          <button
            type="button"
            className={`fases__boton${fase === 'ejecucion' ? ' fases__boton--activa' : ''}`}
            aria-current={fase === 'ejecucion' ? 'step' : undefined}
            disabled={!planCompleto}
            aria-describedby={planCompleto ? undefined : 'fases-ayuda'}
            onClick={() => dispatch({ tipo: 'IR_A_FASE', fase: 'ejecucion' })}
          >
            <span className="fases__numero">2</span>
            Ejecución
          </button>
          {!planCompleto ? (
            <span id="fases-ayuda" className="sr-only">
              Completa la configuración (proyecto, participantes y tareas) para pasar a la ejecución.
            </span>
          ) : null}
        </li>
      </ol>
      {!planCompleto ? (
        <p className="fases__nota">Completa el plan para habilitar la ejecución.</p>
      ) : null}
    </nav>
  )
}
