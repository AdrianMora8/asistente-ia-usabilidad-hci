import { useEffect, useReducer, useState } from 'react'
import { Boton } from '../../components/ui'
import { descargarArchivo } from '../export/descargas'
import { Backlog } from './Backlog'
import { generarMarkdownScrum } from './exportar'
import { cargarScrum, guardarScrum, reducerScrum } from './estado'
import { Retrospectiva } from './Retrospectiva'
import { RevisionSprint } from './RevisionSprint'
import { Tablero } from './Tablero'
import './scrum.css'

type Vista = 'backlog' | 'tablero' | 'revision' | 'retro'

const VISTAS: { id: Vista; etiqueta: string }[] = [
  { id: 'backlog', etiqueta: 'Product Backlog' },
  { id: 'tablero', etiqueta: 'Sprint board' },
  { id: 'revision', etiqueta: 'Revisión del sprint' },
  { id: 'retro', etiqueta: 'Retrospectiva' },
]

export function Scrum({ persistir = true }: { persistir?: boolean }) {
  const [estado, dispatch] = useReducer(reducerScrum, undefined, cargarScrum)
  const [vista, setVista] = useState<Vista>('tablero')

  useEffect(() => {
    if (persistir) guardarScrum(estado)
  }, [estado, persistir])

  return (
    <div className="scrum">
      <div className="ejecucion__barra">
        <div>
          <h2 className="ejecucion__proyecto">Planificación ágil SCRUM</h2>
          <p className="texto-suave">
            Hallazgo de usabilidad → historia de usuario → tarea de sprint → mejora implementada.
          </p>
        </div>
        <div className="ejecucion__acciones">
          <Boton
            variante="primario"
            onClick={() => {
              const ahora = new Date()
              const dos = (n: number) => String(n).padStart(2, '0')
              descargarArchivo(
                `evidencia-scrum-${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}.md`,
                generarMarkdownScrum(estado, ahora),
                'text/markdown;charset=utf-8',
              )
            }}
          >
            Descargar evidencia (.md)
          </Boton>
        <Boton
          onClick={() => {
            if (window.confirm('¿Restablecer el módulo SCRUM a los datos iniciales? Se perderán tus cambios.')) {
              dispatch({ tipo: 'RESTABLECER' })
            }
          }}
        >
          Restablecer datos iniciales
        </Boton>
        </div>
      </div>

      <div className="pestanas" role="group" aria-label="Secciones de SCRUM">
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

      {vista === 'backlog' && <Backlog estado={estado} dispatch={dispatch} />}
      {vista === 'tablero' && <Tablero estado={estado} dispatch={dispatch} />}
      {vista === 'revision' && <RevisionSprint estado={estado} dispatch={dispatch} />}
      {vista === 'retro' && <Retrospectiva estado={estado} dispatch={dispatch} />}
    </div>
  )
}
