import { useState } from 'react'
import { Boton, Campo, Spinner } from '../../components/ui'
import { ErrorApi } from '../../services/api'
import { analizarYPreparar } from './flujoAutomatico'
import type { ResumenFlujo } from './flujoAutomatico'
import type { AccionMatrices, EstadoMatrices } from './estado'

interface Props {
  estado: EstadoMatrices
  dispatch: (accion: AccionMatrices) => void
  /** Se llama cuando el análisis terminó y los resultados ya están guardados. */
  onListo?: () => void
}

/**
 * Entrada principal de la aplicación: se pega la dirección de una página y la aplicación hace el resto
 * (matrices, propuesta de interfaz y backlog) sin formularios.
 */
export function AnalisisRapido({ estado, dispatch, onListo }: Props) {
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
      const r = await analizarYPreparar({ url: url.trim(), permitirLocal: local, renderizar: medir }, estado, setProgreso)
      dispatch({ tipo: 'REEMPLAZAR', estado: r.matrices })
      setResumen(r.resumen)
      onListo?.()
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se pudo analizar la página. Inténtalo de nuevo.')
      if (e instanceof ErrorApi && e.campos?.url) setCampoError(e.campos.url)
    } finally {
      setProgreso('')
    }
  }

  return (
    <section className="tarjeta analisis-rapido" aria-labelledby="titulo-analisis-rapido">
      <h2 id="titulo-analisis-rapido">Pega la dirección de una página</h2>
      <p className="texto-suave">
        La aplicación la revisa con WCAG 2.2 y las heurísticas de Nielsen y te entrega los problemas encontrados, una
        propuesta de interfaz y un backlog de historias de usuario. No hay formularios que llenar.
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
      </details>
      <div className="modulo__acciones">
        <Boton variante="ia" onClick={() => void empezar()} disabled={ocupado}>
          Analizar página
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
          {resumen.propuesta ? ', propuesta de interfaz' : ''}
          {resumen.historias > 0 ? ` y ${resumen.historias} ${resumen.historias === 1 ? 'historia' : 'historias'} de usuario` : ''}.
          {!resumen.propuesta || resumen.historias === 0 ? ' Lo que falte se puede generar desde su pestaña.' : ''}
        </p>
      ) : null}
    </section>
  )
}
