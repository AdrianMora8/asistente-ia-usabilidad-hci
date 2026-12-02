import { useEffect, useReducer, useRef, useState } from 'react'
import { Icono } from './components/Iconos'
import { AyudaUrl } from './components/AyudaUrl'
import { Boton } from './components/ui'
import { AnalisisRapido } from './features/matrices/AnalisisRapido'
import { AnalizarPagina } from './features/matrices/AnalizarPagina'
import type { VistaDestino } from './features/matrices/AnalizarPagina'
import { cargarMatrices, guardarMatrices, reducerMatrices } from './features/matrices/estado'
import { Resultados } from './features/resultados/Resultados'
import type { Pestana } from './features/resultados/Resultados'
import './features/matrices/matrices.css'

const PASOS = ['Pega la dirección', 'Revisa problemas, propuesta y backlog', 'Exporta el informe']

const PESTANA_DE: Record<VistaDestino, Pestana> = {
  heuristica: 'problemas',
  accesibilidad: 'accesibilidad',
  propuesta: 'propuesta',
  trazabilidad: 'trazabilidad',
}

/**
 * Aplicación de una sola entrada: se pega la dirección de una página y se obtienen los problemas, la propuesta
 * de interfaz y el backlog. No hay formularios de configuración ni de observaciones.
 */
export default function AppUrl() {
  const [estado, dispatch] = useReducer(reducerMatrices, undefined, cargarMatrices)
  const [pestana, setPestana] = useState<Pestana>('resumen')
  const [ayudaAbierta, setAyudaAbierta] = useState(false)
  // Con resultados, la caja de entrada se reduce a una barra para que los resultados queden a la vista.
  const [cambiando, setCambiando] = useState(false)
  const resultados = useRef<HTMLDivElement>(null)
  const hayResultados = estado.heuristica.length > 0 || (estado.pantallas?.length ?? 0) > 0

  useEffect(() => guardarMatrices(estado), [estado])

  const mostrarEntrada = !hayResultados || cambiando
  const paso = !hayResultados ? 1 : pestana === 'exportar' ? 3 : 2

  function irAResultados(destino: Pestana = 'resumen') {
    setPestana(destino)
    setCambiando(false)
    // Los resultados aparecen debajo de la caja: se lleva la vista y el foco hasta ellos.
    requestAnimationFrame(() => {
      resultados.current?.scrollIntoView?.({ block: 'start' })
      resultados.current?.focus({ preventScroll: true })
    })
  }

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
              <p>Pega la dirección de una página y obtén sus problemas, una propuesta y el backlog</p>
            </div>
          </div>
          <div className="topbar__acciones">
            <Boton variante="fantasma" onClick={() => setAyudaAbierta(true)}>
              <Icono nombre="ayuda" tamano={18} />
              Ayuda
            </Boton>
            <a className="btn btn--fantasma" href="/?modo=manual">
              Probar con personas
            </a>
            {hayResultados ? (
              <Boton
                variante="fantasma"
                onClick={() => {
                  if (window.confirm('¿Empezar de nuevo? Se borrarán los resultados de este navegador.')) {
                    dispatch({ tipo: 'RESTABLECER' })
                    setPestana('resumen')
                    setCambiando(false)
                  }
                }}
              >
                Empezar de nuevo
              </Boton>
            ) : null}
          </div>
        </div>
      </header>

      <div className="pagina">
        <main id="contenido" tabIndex={-1}>
          <ol className="pasos-flujo" aria-label="Pasos">
            {PASOS.map((p, i) => (
              <li
                key={p}
                className={`pasos-flujo__item${paso === i + 1 ? ' pasos-flujo__item--activo' : ''}${paso > i + 1 ? ' pasos-flujo__item--hecho' : ''}`}
                aria-current={paso === i + 1 ? 'step' : undefined}
              >
                <span className="pasos-flujo__numero">{i + 1}</span>
                {p}
              </li>
            ))}
          </ol>

          {!mostrarEntrada ? (
            <section className="barra-analisis" aria-label="Página analizada">
              <p className="texto-suave">¿Quieres revisar otra página? Los resultados actuales se reemplazan.</p>
              <Boton onClick={() => setCambiando(true)}>Analizar otra página</Boton>
            </section>
          ) : null}

          {mostrarEntrada ? (
            <>
              <AnalisisRapido estado={estado} dispatch={dispatch} onListo={() => irAResultados('resumen')} />

              <details className="tarjeta analisis-rapido__avanzado">
                <summary>Más formas de analizar: sitio con inicio de sesión, HTML pegado o el ejemplo de AutoSolución</summary>
                <AnalizarPagina
                  estado={estado}
                  dispatch={dispatch}
                  sinPlan
                  onIr={(v) => irAResultados(PESTANA_DE[v])}
                />
              </details>
            </>
          ) : null}

          {hayResultados ? (
            <div ref={resultados} tabIndex={-1} style={{ outline: 'none' }}>
              <Resultados estado={estado} dispatch={dispatch} pestana={pestana} onPestana={setPestana} />
            </div>
          ) : null}
        </main>
      </div>
      {ayudaAbierta ? <AyudaUrl onCerrar={() => setAyudaAbierta(false)} /> : null}
    </div>
  )
}
