import { useState } from 'react'
import { useSesion } from '../../state/useSesion'
import { Boton, Spinner } from '../../components/ui'
import { ETIQUETA_RESULTADO } from '../../lib/etiquetas'
import { analizarObservacion, construirRequest, ErrorApi } from '../../services/api'
import { copiarEditable } from '../../state/sesion'
import { BloqueAnalisis } from './BloqueAnalisis'
import { EditorAnalisis } from './EditorAnalisis'
import type { Observacion } from '../../types/contrato'

export function DetalleObservacion({ observacion }: { observacion: Observacion }) {
  const { estado, dispatch } = useSesion()
  const { participantes, tareas } = estado.sesion
  const [editando, setEditando] = useState(false)

  const participante = participantes.find((p) => p.id === observacion.participanteId)
  const tarea = tareas.find((t) => t.id === observacion.tareaId)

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

  const contenido =
    observacion.analisisEditado ?? (observacion.analisis ? copiarEditable(observacion.analisis) : null)

  return (
    <section className="tarjeta" aria-labelledby="titulo-detalle">
      <h2 id="titulo-detalle">
        Observación {observacion.participanteId} · {observacion.tareaId}
      </h2>
      <p className="sr-only" role="status" aria-live="polite">
        {observacion.estado === 'sugerida'
          ? 'Sugerencia de la IA lista para revisar.'
          : observacion.estado === 'editada'
            ? 'Cambios guardados.'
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
              dispatch({ tipo: 'GUARDAR_EDICION', id: observacion.id, edicion })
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
                <Boton onClick={() => setEditando(true)}>Editar</Boton>
                <Boton variante="primario" onClick={() => dispatch({ tipo: 'ACEPTAR', id: observacion.id })}>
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
              dispatch({ tipo: 'GUARDAR_EDICION', id: observacion.id, edicion })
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
