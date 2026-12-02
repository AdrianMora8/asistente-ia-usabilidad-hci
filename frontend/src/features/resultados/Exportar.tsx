import { useMemo, useRef, useState } from 'react'
import { Boton } from '../../components/ui'
import { descargarArchivo, generarPdf } from '../export/descargas'
import { crearSlug } from '../export/formato'
import { generarMarkdownBacklog } from '../matrices/backlog'
import type { EstadoMatrices } from '../matrices/estado'
import { generarMarkdownInforme } from '../matrices/informe'
import { InformePDF } from './InformePDF'
import { VistaPrevia } from './VistaPrevia'
import '../export/export.css'

const dos = (n: number) => String(n).padStart(2, '0')

export function Exportar({ estado }: { estado: EstadoMatrices }) {
  const ahora = useMemo(() => new Date(), [])
  const reporte = useRef<HTMLDivElement>(null)
  const [aviso, setAviso] = useState('')
  const [generando, setGenerando] = useState(false)
  const [previa, setPrevia] = useState(false)
  const fecha = `${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}`
  const slug = crearSlug(estado.sistema.nombre || 'sistema')
  const informeMd = useMemo(() => generarMarkdownInforme(estado, ahora), [estado, ahora])
  const backlogMd = useMemo(() => generarMarkdownBacklog(estado, ahora), [estado, ahora])

  const descargarInforme = () => descargarArchivo(`informe-${slug}-${fecha}.md`, informeMd, 'text/markdown;charset=utf-8')
  const descargarBacklog = () => descargarArchivo(`backlog-${slug}-${fecha}.md`, backlogMd, 'text/markdown;charset=utf-8')

  async function pdf() {
    if (!reporte.current) return
    setGenerando(true)
    setAviso('')
    try {
      await generarPdf(reporte.current, `informe-${slug}-${fecha}.pdf`)
      setAviso('PDF generado.')
    } catch {
      setAviso('No se pudo generar el PDF. Descarga el Markdown e inténtalo de nuevo.')
    } finally {
      setGenerando(false)
    }
  }

  return (
    <div className="modulo__bloque">
      <section className="tarjeta" aria-labelledby="titulo-exportar">
        <h2 id="titulo-exportar">Exportar</h2>
        <p className="texto-suave">
          El informe incluye los problemas, la accesibilidad, la propuesta de interfaz y el backlog. El backlog en
          Markdown trae casillas para pegarlo como issues de GitHub.
        </p>
        <div className="modulo__acciones">
          <Boton variante="primario" onClick={() => setPrevia(true)}>
            Ver vista previa
          </Boton>
          <Boton onClick={descargarInforme}>Descargar informe (.md)</Boton>
          <Boton onClick={descargarBacklog}>Descargar backlog (.md)</Boton>
          <Boton onClick={() => void pdf()} disabled={generando}>
            {generando ? 'Generando PDF…' : 'Descargar informe (PDF)'}
          </Boton>
        </div>
        <p className="texto-suave" role="status" aria-live="polite">
          {aviso}
        </p>
      </section>
      {/* Copia fuera de la vista: de ella sale el PDF, así la página no se alarga con el informe completo. */}
      <div className="export__hoja export__hoja--oculta" aria-hidden="true">
        <InformePDF estado={estado} ahora={ahora} ref={reporte} />
      </div>
      {previa ? (
        <VistaPrevia
          estado={estado}
          ahora={ahora}
          informeMd={informeMd}
          backlogMd={backlogMd}
          generando={generando}
          onCerrar={() => setPrevia(false)}
          onDescargarInforme={descargarInforme}
          onDescargarBacklog={descargarBacklog}
          onDescargarPdf={() => void pdf()}
        />
      ) : null}
    </div>
  )
}
