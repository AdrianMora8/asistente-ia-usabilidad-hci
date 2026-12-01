import { useState } from 'react'
import { Boton, Campo, Spinner } from '../../components/ui'
import { ErrorApi } from '../../services/api'
import { useSesion } from '../../state/useSesion'
import { analizarYPreparar } from './flujoAutomatico'
import type { ResumenFlujo } from './flujoAutomatico'

/**
 * Entrada principal de la aplicación: se pega la dirección de una página y la aplicación hace el resto
 * (proyecto, tareas, matrices y propuesta de interfaz) sin pasar por los formularios.
 */
export function AnalisisRapido() {
  const { estado, dispatch } = useSesion()
  const [url, setUrl] = useState('')
  const [local, setLocal] = useState(false)
  const [medir, setMedir] = useState(false)
  const [progreso, setProgreso] = useState('')
  const [error, setError] = useState('')
  const [campoError, setCampoError] = useState('')
  const [resumen, setResumen] = useState<ResumenFlujo | null>(null)
  const ocupado = progreso !== ''

  async function empezar() {
    setError('')
    setCampoError('')
    setResumen(null)
    if (url.trim() === '') {
      setCampoError('Escribe la dirección de la página.')
      return
    }
    try {
      const r = await analizarYPreparar(
        { url: url.trim(), permitirLocal: local, renderizar: medir },
        { sesion: estado.sesion, dispatchSesion: dispatch, alProgreso: setProgreso },
      )
      setResumen(r)
      window.dispatchEvent(new CustomEvent('abrir-modulo', { detail: 'matrices' }))
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se pudo analizar la página. Inténtalo de nuevo.')
      if (e instanceof ErrorApi && e.campos?.url) setCampoError(e.campos.url)
    } finally {
      setProgreso('')
    }
  }

  return (
    <section className="tarjeta analisis-rapido" aria-labelledby="titulo-analisis-rapido">
      <h2 id="titulo-analisis-rapido">Empieza con la dirección de una página</h2>
      <p className="texto-suave">
        Pega la dirección y la aplicación la revisa con WCAG 2.2 y las heurísticas de Nielsen, y deja listos el proyecto,
        las tareas, las matrices y una propuesta de interfaz. No tienes que llenar los formularios.
      </p>
      {error ? (
        <div className="alerta" role="alert">
          <p>{error}</p>
        </div>
      ) : null}
      <Campo
        id="rapido-url"
        etiqueta="Dirección de la página a evaluar"
        error={campoError}
        ayuda="Ejemplo: https://sitio.com/login"
      >
        <input
          id="rapido-url"
          type="text"
          inputMode="url"
          autoComplete="off"
          placeholder="https://"
          maxLength={2000}
          value={url}
          aria-invalid={campoError ? true : undefined}
          aria-describedby={campoError ? 'rapido-url-error' : undefined}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !ocupado) void empezar()
          }}
        />
      </Campo>
      <details className="analisis-rapido__opciones">
        <summary>Más opciones</summary>
        <div className="casillas">
          <label className="casilla">
            <input type="checkbox" checked={medir} onChange={(e) => setMedir(e.target.checked)} />
            <span>Renderizar con navegador para medir contraste y tamaño de controles (solo en tu equipo).</span>
          </label>
          <label className="casilla">
            <input type="checkbox" checked={local} onChange={(e) => setLocal(e.target.checked)} />
            <span>Permitir dirección local (localhost o red privada; solo en tu equipo).</span>
          </label>
        </div>
        <p className="texto-suave">
          Para páginas con inicio de sesión o HTML pegado usa Matrices y rediseño → Analizar página.
        </p>
      </details>
      <div className="modulo__acciones">
        <Boton variante="ia" onClick={() => void empezar()} disabled={ocupado}>
          Analizar y preparar todo
        </Boton>
      </div>
      {ocupado ? (
        <p className="cargando" role="status" aria-live="polite">
          <Spinner /> {progreso}
        </p>
      ) : null}
      {resumen ? (
        <p role="status" className="texto-suave">
          Listo: {resumen.hallazgos} {resumen.hallazgos === 1 ? 'hallazgo' : 'hallazgos'} en {resumen.pantalla}
          {resumen.tareas > 0 ? `, ${resumen.tareas} tareas en el plan` : ''}
          {resumen.propuesta ? ' y la propuesta de interfaz' : ' (la propuesta se puede generar en su pestaña)'}.
        </p>
      ) : null}
    </section>
  )
}
