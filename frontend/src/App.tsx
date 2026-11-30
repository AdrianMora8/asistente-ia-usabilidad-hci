import { useState } from 'react'
import { useSesion } from './state/useSesion'
import { Boton } from './components/ui'
import { WizardConfiguracion } from './features/configuracion/WizardConfiguracion'
import { Ejecucion } from './features/ejecucion/Ejecucion'
import { Evaluacion } from './features/evaluacion/Evaluacion'
import { Scrum } from './features/scrum/Scrum'

type Modulo = 'asistente' | 'scrum' | 'evaluacion'

export default function App() {
  const { estado, dispatch } = useSesion()
  const [modulo, setModulo] = useState<Modulo>('asistente')

  return (
    <div className="app">
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>
      <header className="cabecera">
        <div className="cabecera__marca">
          <h1>Asistente IA para Pruebas de Usabilidad</h1>
          <p>Convierte observaciones en historias de usuario listas para tu backlog</p>
        </div>
        {modulo === 'asistente' ? (
          <nav className="fases" aria-label="Fase del proyecto">
            <span className={`fases__item${estado.fase === 'configuracion' ? ' fases__item--activa' : ''}`}>
              1 Configuración
            </span>
            <span className={`fases__item${estado.fase === 'ejecucion' ? ' fases__item--activa' : ''}`}>
              2 Ejecución
            </span>
          </nav>
        ) : null}
        <div className="cabecera__acciones">
          {modulo === 'asistente' ? (
            <>
              <Boton onClick={() => dispatch({ tipo: 'CARGAR_EJEMPLO' })}>Cargar ejemplo</Boton>
              <Boton
                onClick={() => {
                  if (window.confirm('¿Seguro que quieres reiniciar la sesión? Se perderán los datos.')) {
                    dispatch({ tipo: 'REINICIAR' })
                  }
                }}
              >
                Reiniciar sesión
              </Boton>
            </>
          ) : null}
        </div>
      </header>

      <div className="pestanas" role="group" aria-label="Módulo de la aplicación">
        <button
          type="button"
          className={`pestanas__item${modulo === 'asistente' ? ' pestanas__item--activa' : ''}`}
          aria-pressed={modulo === 'asistente'}
          onClick={() => setModulo('asistente')}
        >
          Asistente IA
        </button>
        <button
          type="button"
          className={`pestanas__item${modulo === 'scrum' ? ' pestanas__item--activa' : ''}`}
          aria-pressed={modulo === 'scrum'}
          onClick={() => setModulo('scrum')}
        >
          Planificación SCRUM
        </button>
        <button
          type="button"
          className={`pestanas__item${modulo === 'evaluacion' ? ' pestanas__item--activa' : ''}`}
          aria-pressed={modulo === 'evaluacion'}
          onClick={() => setModulo('evaluacion')}
        >
          Evaluación SUS
        </button>
      </div>

      {modulo === 'asistente' && estado.sesion.demo ? (
        <div className="aviso aviso--demo" role="note">
          <p>
            <strong>Datos de demostración.</strong> El proyecto, los participantes y las observaciones son de ejemplo
            y no son resultados reales. Las exportaciones lo indican.
          </p>
          <Boton
            onClick={() => {
              if (window.confirm('Se borrarán los datos de ejemplo y empezarás con una sesión vacía. ¿Continuar?')) {
                dispatch({ tipo: 'REINICIAR' })
              }
            }}
          >
            Empezar con datos reales
          </Boton>
        </div>
      ) : null}

      <main id="contenido" tabIndex={-1}>
        {modulo === 'scrum' ? (
          <Scrum />
        ) : modulo === 'evaluacion' ? (
          <Evaluacion />
        ) : estado.fase === 'configuracion' ? (
          <WizardConfiguracion />
        ) : (
          <Ejecucion />
        )}
      </main>
    </div>
  )
}
