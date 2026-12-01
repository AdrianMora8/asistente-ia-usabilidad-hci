import { useEffect, useState } from 'react'
import { useSesion } from './state/useSesion'
import { Ayuda } from './components/Ayuda'
import { Bienvenida } from './components/Bienvenida'
import { Fases } from './components/Fases'
import { Icono } from './components/Iconos'
import type { NombreIcono } from './components/Iconos'
import { Boton } from './components/ui'
import { WizardConfiguracion } from './features/configuracion/WizardConfiguracion'
import { Ejecucion } from './features/ejecucion/Ejecucion'
import { Evaluacion } from './features/evaluacion/Evaluacion'
import { AnalisisRapido } from './features/matrices/AnalisisRapido'
import { Matrices } from './features/matrices/Matrices'

type Modulo = 'asistente' | 'evaluacion' | 'matrices'

const MODULOS: { id: Modulo; etiqueta: string; icono: NombreIcono }[] = [
  { id: 'asistente', etiqueta: 'Asistente IA', icono: 'destellos' },
  { id: 'evaluacion', etiqueta: 'Evaluación SUS', icono: 'evaluacion' },
  { id: 'matrices', etiqueta: 'Matrices y rediseño', icono: 'matriz' },
]

const CLAVE_GUIA = 'usabilidad.guia.oculta'

function guiaOculta(): boolean {
  try {
    return localStorage.getItem(CLAVE_GUIA) === '1'
  } catch {
    return false
  }
}

export default function App() {
  const { estado, dispatch } = useSesion()
  const [modulo, setModulo] = useState<Modulo>('asistente')
  const [ayudaAbierta, setAyudaAbierta] = useState(false)

  // Otras pantallas piden cambiar de módulo con este evento (por ejemplo, pasar una observación a las matrices).
  useEffect(() => {
    const abrir = (e: Event) => {
      const destino = (e as CustomEvent<string>).detail
      if (MODULOS.some((m) => m.id === destino)) setModulo(destino as Modulo)
    }
    window.addEventListener('abrir-modulo', abrir)
    return () => window.removeEventListener('abrir-modulo', abrir)
  }, [])
  // La guía de bienvenida se ofrece solo a quien llega con la sesión vacía y no la ocultó antes.
  const [guiaVisible, setGuiaVisible] = useState(
    () => estado.sesion.observaciones.length === 0 && estado.sesion.proyecto.nombre.trim() === '' && !guiaOculta(),
  )

  function ocultarGuia() {
    setGuiaVisible(false)
    try {
      localStorage.setItem(CLAVE_GUIA, '1')
    } catch {
      /* sin almacenamiento: la guía se oculta solo en esta visita */
    }
  }

  const mostrarGuia = modulo === 'asistente' && guiaVisible && estado.fase === 'configuracion' && estado.paso === 1

  return (
    <div className="app">
      <a className="saltar" href="#contenido">
        Saltar al contenido
      </a>

      <header className="topbar">
        <div className="topbar__interior">
          <div className="marca">
            <span className="marca__logo">
              <Icono nombre="destellos" tamano={24} />
            </span>
            <div className="marca__texto">
              <h1>Asistente IA para Pruebas de Usabilidad</h1>
              <p>Convierte observaciones en historias de usuario listas para tu backlog</p>
            </div>
          </div>
          <div className="topbar__acciones">
            <Boton variante="fantasma" onClick={() => setAyudaAbierta(true)}>
              <Icono nombre="ayuda" tamano={18} />
              Ayuda
            </Boton>
            {modulo === 'asistente' ? (
              <>
                <Boton variante="fantasma" onClick={() => dispatch({ tipo: 'CARGAR_EJEMPLO' })}>
                  Cargar ejemplo
                </Boton>
                <Boton
                  variante="fantasma"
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
        </div>
        <nav className="modulos" aria-label="Módulos de la aplicación">
          <div className="modulos__interior">
            {MODULOS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`modulos__item${modulo === m.id ? ' modulos__item--activo' : ''}`}
                aria-current={modulo === m.id ? 'page' : undefined}
                onClick={() => setModulo(m.id)}
              >
                <Icono nombre={m.icono} tamano={18} />
                {m.etiqueta}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <div className="pagina">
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

        {modulo === 'asistente' ? <Fases /> : null}

        {mostrarGuia ? (
          <Bienvenida
            onEmpezar={() => document.getElementById('nombre')?.focus()}
            onEjemplo={() => dispatch({ tipo: 'CARGAR_EJEMPLO' })}
            onOcultar={ocultarGuia}
          />
        ) : null}

        <main id="contenido" tabIndex={-1}>
          {modulo === 'evaluacion' ? (
            <Evaluacion />
          ) : modulo === 'matrices' ? (
            <Matrices />
          ) : estado.fase === 'configuracion' ? (
            <>
              {estado.paso === 1 ? <AnalisisRapido /> : null}
              <WizardConfiguracion />
            </>
          ) : (
            <Ejecucion />
          )}
        </main>
      </div>

      {ayudaAbierta ? <Ayuda onCerrar={() => setAyudaAbierta(false)} /> : null}
    </div>
  )
}
