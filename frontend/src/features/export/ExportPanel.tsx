import { useEffect, useMemo, useRef, useState } from 'react'
import { Boton } from '../../components/ui'
import type { Sesion } from '../../types/contrato'
import { descargarArchivo, generarPdf } from './descargas'
import { nombreArchivo } from './formato'
import { obtenerHallazgos } from './hallazgos'
import { generarMarkdown } from './markdown'
import { ReportePDF } from './ReportePDF'
import './export.css'

interface Props {
  sesion: Sesion
  onCerrar: () => void
}

type Vista = 'pdf' | 'markdown'

export function ExportPanel({ sesion, onCerrar }: Props) {
  const [vista, setVista] = useState<Vista>(() =>
    new URLSearchParams(window.location.search).get('vista') === 'md' ? 'markdown' : 'pdf',
  )
  const [aviso, setAviso] = useState('')
  const [generando, setGenerando] = useState(false)
  const ahora = useMemo(() => new Date(), [])
  const reporteRef = useRef<HTMLDivElement>(null)

  const vacio = obtenerHallazgos(sesion).length === 0
  const markdown = useMemo(() => generarMarkdown(sesion, ahora), [sesion, ahora])

  useEffect(() => {
    function alTeclear(evento: KeyboardEvent) {
      if (evento.key === 'Escape') onCerrar()
    }
    window.addEventListener('keydown', alTeclear)
    return () => window.removeEventListener('keydown', alTeclear)
  }, [onCerrar])

  async function copiar() {
    try {
      await navigator.clipboard.writeText(markdown)
      setAviso('Markdown copiado al portapapeles.')
    } catch {
      setAviso('No se pudo copiar. Selecciona el texto y cópialo manualmente.')
    }
  }

  function descargarMarkdown() {
    descargarArchivo(nombreArchivo(sesion, 'md', ahora), markdown, 'text/markdown;charset=utf-8')
    setAviso('Archivo Markdown descargado.')
  }

  async function descargarPdf() {
    if (!reporteRef.current) return
    setGenerando(true)
    try {
      await generarPdf(reporteRef.current, nombreArchivo(sesion, 'pdf', ahora))
      setAviso('PDF descargado.')
    } catch {
      setAviso('No se pudo generar el PDF. Inténtalo de nuevo.')
    } finally {
      setGenerando(false)
    }
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-export">
      <div className="modal__caja">
        <header className="export__cabecera">
          <h2 id="titulo-export">Exportar hallazgos</h2>
          <Boton onClick={onCerrar}>Cerrar</Boton>
        </header>

        <div className="export__pestanas" role="tablist" aria-label="Formato de exportación">
          <button
            type="button"
            role="tab"
            aria-selected={vista === 'pdf'}
            className={`export__pestana${vista === 'pdf' ? ' export__pestana--activa' : ''}`}
            onClick={() => setVista('pdf')}
          >
            Vista PDF
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={vista === 'markdown'}
            className={`export__pestana${vista === 'markdown' ? ' export__pestana--activa' : ''}`}
            onClick={() => setVista('markdown')}
          >
            Vista Markdown
          </button>
        </div>

        {vacio ? (
          <p className="alerta-info">
            No hay hallazgos refinados para exportar. Analiza una observación con IA y acéptala o
            edítala primero.
          </p>
        ) : null}

        <div className="export__acciones">
          {vista === 'pdf' ? (
            <>
              <Boton onClick={() => window.print()} disabled={vacio}>
                Imprimir
              </Boton>
              <Boton variante="primario" onClick={descargarPdf} disabled={vacio || generando}>
                {generando ? 'Generando PDF…' : 'Descargar PDF'}
              </Boton>
            </>
          ) : (
            <>
              <Boton onClick={copiar} disabled={vacio}>
                Copiar
              </Boton>
              <Boton variante="primario" onClick={descargarMarkdown} disabled={vacio}>
                Descargar .md
              </Boton>
            </>
          )}
        </div>

        <p className="export__aviso" role="status" aria-live="polite">
          {aviso}
        </p>

        <div role="tabpanel" className={vista === 'pdf' ? 'export__hoja' : undefined}>
          {vista === 'pdf' ? (
            <ReportePDF sesion={sesion} ahora={ahora} ref={reporteRef} />
          ) : (
            <pre className="editor-md" aria-label="Contenido Markdown">
              {markdown}
            </pre>
          )}
        </div>
      </div>
    </div>
  )
}