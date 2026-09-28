import { useSesion } from './state/useSesion'
import { Boton } from './components/ui'
import { WizardConfiguracion } from './features/configuracion/WizardConfiguracion'
import { Ejecucion } from './features/ejecucion/Ejecucion'

export default function App() {
  const { estado, dispatch } = useSesion()

  return (
    <div className="app">
      <header className="cabecera">
        <div className="cabecera__marca">
          <h1>Asistente IA para Pruebas de Usabilidad</h1>
          <p>Convierte observaciones en historias de usuario listas para tu backlog</p>
        </div>
        <nav className="fases" aria-label="Fase del proyecto">
          <span className={`fases__item${estado.fase === 'configuracion' ? ' fases__item--activa' : ''}`}>
            1 Configuración
          </span>
          <span className={`fases__item${estado.fase === 'ejecucion' ? ' fases__item--activa' : ''}`}>
            2 Ejecución
          </span>
        </nav>
        <div className="cabecera__acciones">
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
        </div>
      </header>
      <main>{estado.fase === 'configuracion' ? <WizardConfiguracion /> : <Ejecucion />}</main>
    </div>
  )
}
