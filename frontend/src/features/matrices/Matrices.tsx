import { useEffect, useReducer, useState } from 'react'
import { Boton, Campo } from '../../components/ui'
import { useSesion } from '../../state/useSesion'
import { descargarArchivo } from '../export/descargas'
import { crearSlug } from '../export/formato'
import { AnalizarPagina } from './AnalizarPagina'
import { descartarBorrador, leerBorrador } from './desdeObservacion'
import { leerVistaInicial } from './flujoAutomatico'
import { generarMarkdownInforme } from './informe'
import { MatrizAccesibilidad } from './MatrizAccesibilidad'
import { MatrizHeuristica } from './MatrizHeuristica'
import { PropuestaInterfaz } from './PropuestaInterfaz'
import { RecorridoCognitivo } from './RecorridoCognitivo'
import { Trazabilidad } from './Trazabilidad'
import { cargarMatrices, guardarMatrices, reducerMatrices } from './estado'
import './matrices.css'

type Vista = 'analizar' | 'heuristica' | 'recorrido' | 'accesibilidad' | 'propuesta' | 'trazabilidad'

const VISTAS: { id: Vista; etiqueta: string }[] = [
  { id: 'analizar', etiqueta: 'Analizar página' },
  { id: 'heuristica', etiqueta: 'Matriz heurística' },
  { id: 'recorrido', etiqueta: 'Recorrido cognitivo' },
  { id: 'accesibilidad', etiqueta: 'Accesibilidad y estándares' },
  { id: 'propuesta', etiqueta: 'Propuesta de interfaz' },
  { id: 'trazabilidad', etiqueta: 'Trazabilidad' },
]

export function Matrices({ persistir = true }: { persistir?: boolean }) {
  const [estado, dispatch] = useReducer(reducerMatrices, undefined, cargarMatrices)
  // Tras «Analizar y preparar todo» se abre directamente en lo que se generó.
  const [vista, setVista] = useState<Vista>(() => {
    const pedida = leerVistaInicial()
    return VISTAS.some((v) => v.id === pedida) ? (pedida as Vista) : 'heuristica'
  })
  const { estado: sesionEstado } = useSesion()
  // Borrador que llega desde una observación: se lee al abrir y se limpia después para no repetirlo.
  const [borrador] = useState(leerBorrador)

  useEffect(() => {
    if (borrador) descartarBorrador()
  }, [borrador])

  useEffect(() => {
    if (persistir) guardarMatrices(estado)
  }, [estado, persistir])

  function descargar() {
    const ahora = new Date()
    const dos = (n: number) => String(n).padStart(2, '0')
    const fecha = `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`
    descargarArchivo(
      `evaluacion-${crearSlug(estado.sistema.nombre || 'sistema')}-${fecha}.md`,
      generarMarkdownInforme(estado, ahora, sesionEstado.sesion.demo === true),
      'text/markdown;charset=utf-8',
    )
  }

  return (
    <div className="modulo">
      <div className="ejecucion__barra">
        <div>
          <h2 className="ejecucion__proyecto">Matrices de evaluación y rediseño</h2>
          <p className="texto-suave">
            Evalúa una interfaz con los métodos vistos en clase, obtén las matrices con sus mejoras y pide a la IA una
            propuesta de pantalla.
          </p>
        </div>
        <div className="ejecucion__acciones">
          <Boton variante="primario" onClick={descargar}>
            Descargar informe (.md)
          </Boton>
          <Boton
            onClick={() => {
              if (window.confirm('¿Borrar todas las matrices y la propuesta? No se puede deshacer.')) {
                dispatch({ tipo: 'RESTABLECER' })
              }
            }}
          >
            Borrar matrices
          </Boton>
        </div>
      </div>

      <section className="tarjeta" aria-labelledby="titulo-sistema">
        <h2 id="titulo-sistema">Sistema evaluado</h2>
        <div className="rejilla rejilla--2">
          <Campo id="sis-nombre" etiqueta="Nombre del sistema">
            <input
              id="sis-nombre"
              value={estado.sistema.nombre}
              maxLength={100}
              onChange={(e) => dispatch({ tipo: 'SISTEMA_GUARDAR', sistema: { ...estado.sistema, nombre: e.target.value } })}
            />
          </Campo>
          <Campo id="sis-url" etiqueta="Dirección (opcional)">
            <input
              id="sis-url"
              value={estado.sistema.url}
              maxLength={200}
              onChange={(e) => dispatch({ tipo: 'SISTEMA_GUARDAR', sistema: { ...estado.sistema, url: e.target.value } })}
            />
          </Campo>
        </div>
        <p className="texto-suave">No escribas aquí contraseñas ni datos personales: se guardan en este navegador y se envían a la IA.</p>
        <p className="texto-suave">
          ¿Quieres que la aplicación revise una página por ti? Usa la pestaña «Analizar página»: llena estas matrices con
          lo que encuentre.
        </p>
      </section>

      <div className="pestanas" role="group" aria-label="Métodos de evaluación">
        {VISTAS.map((v) => (
          <button
            key={v.id}
            type="button"
            className={`pestanas__item${vista === v.id ? ' pestanas__item--activa' : ''}`}
            aria-pressed={vista === v.id}
            onClick={() => setVista(v.id)}
          >
            {v.etiqueta}
          </button>
        ))}
      </div>

      {vista === 'analizar' && <AnalizarPagina estado={estado} dispatch={dispatch} onIr={setVista} />}
      {vista === 'heuristica' && <MatrizHeuristica
          estado={estado}
          dispatch={dispatch}
          borrador={borrador}
          observaciones={sesionEstado.sesion.observaciones}
          tareas={sesionEstado.sesion.tareas}
        />}
      {vista === 'recorrido' && <RecorridoCognitivo estado={estado} dispatch={dispatch} />}
      {vista === 'accesibilidad' && <MatrizAccesibilidad estado={estado} dispatch={dispatch} />}
      {vista === 'propuesta' && <PropuestaInterfaz estado={estado} dispatch={dispatch} />}
      {vista === 'trazabilidad' && <Trazabilidad estado={estado} dispatch={dispatch} />}
    </div>
  )
}
