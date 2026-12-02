import { useRef, useState } from 'react'
import { Boton } from '../../components/ui'
import { useDialogo } from '../../components/useDialogo'
import type { EstadoMatrices } from '../matrices/estado'
import { InformePDF } from './InformePDF'

type Vista = 'informe' | 'informe-md' | 'backlog-md'

const VISTAS: { id: Vista; etiqueta: string; ayuda: string }[] = [
  { id: 'informe', etiqueta: 'Informe (PDF)', ayuda: 'Así se verá el PDF.' },
  { id: 'informe-md', etiqueta: 'Informe (Markdown)', ayuda: 'El informe en texto, para pegarlo en un documento o en GitHub.' },
  { id: 'backlog-md', etiqueta: 'Backlog (Markdown)', ayuda: 'Las historias con casillas, para pegarlas como issues de GitHub.' },
]

interface Props {
  estado: EstadoMatrices
  ahora: Date
  informeMd: string
  backlogMd: string
  generando: boolean
  onCerrar: () => void
  onDescargarInforme: () => void
  onDescargarBacklog: () => void
  onDescargarPdf: () => void
}

/** Vista previa de lo que se va a descargar, en una ventana para no alargar la página. */
export function VistaPrevia({
  estado,
  ahora,
  informeMd,
  backlogMd,
  generando,
  onCerrar,
  onDescargarInforme,
  onDescargarBacklog,
  onDescargarPdf,
}: Props) {
  const caja = useRef<HTMLDivElement>(null)
  const [vista, setVista] = useState<Vista>('informe')
  useDialogo(caja, onCerrar)
  const actual = VISTAS.find((v) => v.id === vista)!

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-vista-previa">
      <div className="modal__caja vista-previa" ref={caja}>
        <header className="export__cabecera">
          <h2 id="titulo-vista-previa">Vista previa</h2>
          <Boton onClick={onCerrar}>Cerrar</Boton>
        </header>

        <div className="pestanas" role="group" aria-label="Qué previsualizar">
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
        <p className="texto-suave">{actual.ayuda}</p>

        <div className="vista-previa__cuerpo">
          {vista === 'informe' ? (
            <div className="export__hoja">
              <InformePDF estado={estado} ahora={ahora} />
            </div>
          ) : (
            <pre className="vista-previa__texto" tabIndex={0} aria-label={actual.etiqueta}>
              {vista === 'informe-md' ? informeMd : backlogMd}
            </pre>
          )}
        </div>

        <footer className="vista-previa__pie">
          {vista === 'informe' ? (
            <Boton variante="primario" onClick={onDescargarPdf} disabled={generando}>
              {generando ? 'Generando PDF…' : 'Descargar PDF'}
            </Boton>
          ) : (
            <Boton variante="primario" onClick={vista === 'informe-md' ? onDescargarInforme : onDescargarBacklog}>
              Descargar {vista === 'informe-md' ? 'informe' : 'backlog'} (.md)
            </Boton>
          )}
          <Boton onClick={onCerrar}>Cerrar</Boton>
        </footer>
      </div>
    </div>
  )
}
