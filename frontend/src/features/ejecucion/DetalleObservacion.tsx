import { useState } from 'react'
import { useSesion } from '../../state/useSesion'
import { Boton, Spinner } from '../../components/ui'
import { ETIQUETA_DECISION, ETIQUETA_RESULTADO } from '../../lib/etiquetas'
import { analizarObservacion, construirRequest, ErrorApi } from '../../services/api'
import { copiarEditable } from '../../state/sesion'
import { formatearFechaHora } from '../export/formato'
import { construirBorrador, guardarBorrador } from '../matrices/desdeObservacion'
import { BloqueAnalisis } from './BloqueAnalisis'
import { EditorAnalisis } from './EditorAnalisis'
import { FormularioObservacion } from './FormularioObservacion'
import type { Observacion } from '../../types/contrato'

export function DetalleObservacion({ observacion }: { observacion: Observacion }) {
  const { estado, dispatch } = useSesion()
  const { participantes, tareas } = estado.sesion
  const [editando, setEditando] = useState(false)
  const [editandoDatos, setEditandoDatos] = useState(false)

  const participante = participantes.find((p) => p.id === observacion.participanteId)
  const tarea = tareas.find((t) => t.id === observacion.tareaId)

  /** Lleva el problema de esta observación a la matriz heurística como borrador para confirmar. */
  function pasarAMatriz() {
    guardarBorrador(construirBorrador(observacion, tarea))
    window.dispatchEvent(new CustomEvent('abrir-modulo', { detail: 'matrices' }))
  }

  async function analizar() {
    dispatch({ tipo: 'ANALISIS_INICIO', id: observacion.id })
    try {
      const analisis = await analizarObservacion(construirRequest(observacion, participantes, tareas))
      dispatch({ tipo: 'ANALISIS_OK', id: observacion.id, analisis })
    } catch (error) {
      const mensaje =
        error instanceof ErrorApi ? error.message : 'Ocurrió un error inesperado. Inténtalo de nuevo.'
      dispatch({ tipo: 'ANALISIS_ERROR', id: observacion.id, mensaje })
    }
  }

  function terminarEdicionDatos() {
    setEditandoDatos(false)
    setEditando(false)
    requestAnimationFrame(() => document.getElementById('titulo-detalle')?.focus())
  }

  function descartar() {
    dispatch({ tipo: 'DESCARTAR_SUGERENCIA', id: observacion.id, fecha: new Date().toISOString() })
    requestAnimationFrame(() => document.getElementById('titulo-detalle')?.focus())
  }

  function eliminar() {
    const texto =
      observacion.estado === 'capturada'
        ? '¿Eliminar esta observación?'
        : '¿Eliminar esta observación y su análisis? No se puede deshacer.'
    if (window.confirm(texto)) dispatch({ tipo: 'ELIMINAR_OBSERVACION', id: observacion.id })
  }

  const decisiones = observacion.decisiones ?? []
  const ultima = decisiones[decisiones.length - 1]

  const contenido =
    observacion.analisisEditado ?? (observacion.analisis ? copiarEditable(observacion.analisis) : null)

  if (editandoDatos) {
    return <FormularioObservacion observacion={observacion} onTerminar={terminarEdicionDatos} />
  }

  return (
    <section className="tarjeta" aria-labelledby="titulo-detalle">
      <h2 id="titulo-detalle" tabIndex={-1}>
        Observación {observacion.participanteId} · {observacion.tareaId}
      </h2>
      <p className="sr-only" role="status" aria-live="polite">
        {observacion.estado === 'sugerida'
          ? 'Sugerencia de la IA lista para revisar.'
          : observacion.estado === 'editada'
            ? 'Cambios guardados.'
            : observacion.estado === 'capturada' && ultima?.tipo === 'descartada'
              ? 'Sugerencia descartada. Puedes volver a analizar la observación.'
              : ''}
      </p>
      <dl className="resumen">
        <div>
          <dt>Participante</dt>
          <dd>{participante ? `${participante.id} — ${participante.perfil}` : observacion.participanteId}</dd>
        </div>
        <div>
          <dt>Tarea</dt>
          <dd>{tarea ? `${tarea.id} — ${tarea.descripcion}` : observacion.tareaId}</dd>
        </div>
        <div>
          <dt>Resultado</dt>
          <dd>
            {ETIQUETA_RESULTADO[observacion.resultado]} · {observacion.tiempoSegundos} s ·{' '}
            {observacion.numeroErrores} {observacion.numeroErrores === 1 ? 'error' : 'errores'}
          </dd>
        </div>
        <div>
          <dt>Versión evaluada</dt>
          <dd>{observacion.version === 'inicial' ? 'Versión inicial' : 'Versión final'}</dd>
        </div>
        {observacion.satisfaccion !== undefined ? (
          <div>
            <dt>Satisfacción</dt>
            <dd>{observacion.satisfaccion} de 5</dd>
          </div>
        ) : null}
        <div>
          <dt>Comentario</dt>
          <dd>“{observacion.comentario}”</dd>
        </div>
        {observacion.problemaDetectado ? (
          <div>
            <dt>Problema detectado</dt>
            <dd>{observacion.problemaDetectado}</dd>
          </div>
        ) : null}
      </dl>

      {decisiones.length > 0 && (
        <section aria-label="Decisiones sobre la IA">
          <h3 className="bloque__subtitulo">Decisiones sobre la IA</h3>
          <ul className="lista-decisiones">
            {decisiones.map((dec, i) => (
              <li key={`${i}-${dec.fecha}`}>
                {ETIQUETA_DECISION[dec.tipo]} · {formatearFechaHora(new Date(dec.fecha))}
              </li>
            ))}
          </ul>
        </section>
      )}

      {observacion.estado !== 'cargando' && (
        <div className="modulo__acciones">
          <Boton onClick={() => setEditandoDatos(true)}>Editar observación</Boton>
          <Boton onClick={eliminar}>Eliminar observación</Boton>
          <Boton onClick={pasarAMatriz}>Pasar a la matriz heurística</Boton>
        </div>
      )}

      {observacion.estado === 'capturada' && (
        <Boton variante="ia" onClick={analizar}>
          Analizar con IA
        </Boton>
      )}

      {observacion.estado === 'cargando' && (
        <p className="cargando" role="status" aria-live="polite">
          <Spinner /> Generando sugerencia…
        </p>
      )}

      {observacion.estado === 'error' && (
        <div className="alerta" role="alert">
          <p>{observacion.errorMensaje}</p>
          <Boton onClick={analizar}>Reintentar</Boton>
        </div>
      )}

      {observacion.estado === 'sugerida' &&
        contenido &&
        (editando ? (
          <EditorAnalisis
            inicial={contenido}
            onCancelar={() => setEditando(false)}
            onGuardar={(edicion) => {
              dispatch({ tipo: 'GUARDAR_EDICION', id: observacion.id, edicion, fecha: new Date().toISOString() })
              setEditando(false)
            }}
          />
        ) : (
          <BloqueAnalisis
            variante="ia"
            etiqueta="Sugerido por IA"
            origen={observacion.analisis?.origen}
            contenido={contenido}
            acciones={
              <>
                <Boton onClick={descartar}>Descartar</Boton>
                <Boton onClick={() => setEditando(true)}>Editar</Boton>
                <Boton
                  variante="primario"
                  onClick={() => dispatch({ tipo: 'ACEPTAR', id: observacion.id, fecha: new Date().toISOString() })}
                >
                  Aceptar
                </Boton>
              </>
            }
          />
        ))}

      {observacion.estado === 'editada' &&
        contenido &&
        (editando ? (
          <EditorAnalisis
            inicial={contenido}
            onCancelar={() => setEditando(false)}
            onGuardar={(edicion) => {
              dispatch({ tipo: 'GUARDAR_EDICION', id: observacion.id, edicion, fecha: new Date().toISOString() })
              setEditando(false)
            }}
          />
        ) : (
          <BloqueAnalisis
            variante="humano"
            etiqueta={observacion.modificado ? 'Editado por ti' : 'Aceptado por ti'}
            contenido={contenido}
            acciones={<Boton onClick={() => setEditando(true)}>Editar</Boton>}
          />
        ))}
    </section>
  )
}
