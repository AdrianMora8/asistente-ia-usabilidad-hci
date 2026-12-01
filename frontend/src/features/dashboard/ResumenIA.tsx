import { useState } from 'react'
import { Boton, Spinner } from '../../components/ui'
import { construirResumenRequest, ErrorApi, MAX_OBSERVACIONES_RESUMEN, resumirEvaluacion } from '../../services/api'
import { useSesion } from '../../state/useSesion'
import { formatearFechaHora } from '../export/formato'

type Estado = 'reposo' | 'cargando' | 'error'

export function ResumenIA() {
  const { estado, dispatch } = useSesion()
  const { sesion } = estado
  const resumen = sesion.resumenIA
  const total = sesion.observaciones.length

  const [carga, setCarga] = useState<Estado>('reposo')
  const [mensaje, setMensaje] = useState('')
  const [editando, setEditando] = useState(false)
  const [texto, setTexto] = useState('')
  const [errorTexto, setErrorTexto] = useState(false)

  async function generar() {
    setCarga('cargando')
    setEditando(false)
    try {
      const r = await resumirEvaluacion(construirResumenRequest(sesion))
      dispatch({
        tipo: 'RESUMEN_GUARDAR',
        resumen: {
          ...r,
          generadoEn: new Date().toISOString(),
          observaciones: Math.min(total, MAX_OBSERVACIONES_RESUMEN),
          editado: false,
        },
      })
      setCarga('reposo')
    } catch (error) {
      setMensaje(error instanceof ErrorApi ? error.message : 'Ocurrió un error inesperado. Inténtalo de nuevo.')
      setCarga('error')
    }
  }

  function guardarTexto() {
    if (!resumen) return
    const limpio = texto.trim()
    if (limpio === '') {
      setErrorTexto(true)
      return
    }
    dispatch({
      tipo: 'RESUMEN_GUARDAR',
      resumen: { ...resumen, resumen: limpio, editado: resumen.editado || limpio !== resumen.resumen },
    })
    setEditando(false)
    setErrorTexto(false)
  }

  const desactualizado = resumen !== undefined && resumen.observaciones !== Math.min(total, MAX_OBSERVACIONES_RESUMEN)

  return (
    <section className="tarjeta resumen-ia" aria-labelledby="titulo-resumen-ia">
      <h2 id="titulo-resumen-ia">Resumen de la evaluación con IA</h2>
      <p className="texto-suave">
        La IA resume todas las observaciones registradas, las agrupa por tipo de problema y propone prioridades y
        recomendaciones. Es un borrador: revísalo antes de exportarlo.
      </p>

      <div className="modulo__acciones">
        <Boton variante="ia" onClick={generar} disabled={total === 0 || carga === 'cargando'}>
          {resumen ? 'Regenerar resumen' : 'Generar resumen con IA'}
        </Boton>
        {total === 0 ? <span className="texto-suave">Registra al menos una observación.</span> : null}
        {total > MAX_OBSERVACIONES_RESUMEN ? (
          <span className="texto-suave">Se usarán las primeras {MAX_OBSERVACIONES_RESUMEN} observaciones.</span>
        ) : null}
      </div>

      {carga === 'cargando' && (
        <p className="cargando" role="status" aria-live="polite">
          <Spinner /> Generando resumen…
        </p>
      )}

      {carga === 'error' && (
        <div className="alerta" role="alert">
          <p>{mensaje}</p>
          <Boton onClick={generar}>Reintentar</Boton>
        </div>
      )}

      {resumen && (
        <section
          className={`bloque ${resumen.editado ? 'bloque--humano' : 'bloque--ia'}`}
          aria-label={resumen.editado ? 'Resumen editado por ti' : 'Resumen sugerido por IA'}
        >
          <header className="bloque__cabecera">
            <span className="bloque__etiqueta">{resumen.editado ? 'Editado por ti' : 'Sugerido por IA'}</span>
            <span className="chip chip--neutro">{resumen.origen === 'gemini' ? 'Gemini' : 'Simulado'}</span>
          </header>

          {editando ? (
            <div className="campo">
              <label htmlFor="resumen-texto" className="campo__etiqueta">
                Texto del resumen
              </label>
              <textarea
                id="resumen-texto"
                rows={5}
                value={texto}
                aria-invalid={errorTexto ? true : undefined}
                onChange={(e) => setTexto(e.target.value)}
              />
              {errorTexto ? (
                <p className="campo__error" role="alert">
                  Escribe el resumen.
                </p>
              ) : null}
            </div>
          ) : (
            <p className="bloque__historia">{resumen.resumen}</p>
          )}

          <h4 className="bloque__subtitulo">Categorías de problemas</h4>
          <ul className="bloque__criterios">
            {resumen.categorias.map((c) => (
              <li key={c.nombre}>
                {c.nombre}: {c.cantidad}
              </li>
            ))}
          </ul>
          <h4 className="bloque__subtitulo">Prioridades</h4>
          <ol className="bloque__criterios">
            {resumen.prioridades.map((p, i) => (
              <li key={`${i}-${p}`}>{p}</li>
            ))}
          </ol>
          <h4 className="bloque__subtitulo">Recomendaciones</h4>
          <ul className="bloque__criterios">
            {resumen.recomendaciones.map((r, i) => (
              <li key={`${i}-${r}`}>{r}</li>
            ))}
          </ul>

          <p className="texto-suave">
            Generado con {resumen.observaciones} observaciones el {formatearFechaHora(new Date(resumen.generadoEn))}.
          </p>
          {desactualizado ? (
            <p className="aviso" role="note">
              Cambió el número de observaciones desde que se generó el resumen. Regéneralo para que esté al día.
            </p>
          ) : null}

          <div className="bloque__acciones">
            {editando ? (
              <>
                <Boton onClick={() => setEditando(false)}>Cancelar</Boton>
                <Boton variante="primario" onClick={guardarTexto}>
                  Guardar texto
                </Boton>
              </>
            ) : (
              <>
                <Boton onClick={() => dispatch({ tipo: 'RESUMEN_DESCARTAR' })}>Descartar resumen</Boton>
                <Boton
                  onClick={() => {
                    setTexto(resumen.resumen)
                    setErrorTexto(false)
                    setEditando(true)
                  }}
                >
                  Editar texto
                </Boton>
              </>
            )}
          </div>
        </section>
      )}
    </section>
  )
}
