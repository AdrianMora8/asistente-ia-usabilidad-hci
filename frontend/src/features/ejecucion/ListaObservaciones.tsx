import { useSesion } from '../../state/useSesion'
import { EstadoVacio } from '../../components/EstadoVacio'
import { Boton } from '../../components/ui'
import { ICONO_RESULTADO, ETIQUETA_RESULTADO } from '../../lib/etiquetas'
import type { Observacion } from '../../types/contrato'

function textoEstado(o: Observacion): string {
  switch (o.estado) {
    case 'capturada':
      return 'Sin analizar'
    case 'cargando':
      return 'Analizando…'
    case 'sugerida':
      return 'Sugerida por IA'
    case 'editada':
      return o.modificado ? 'Editada' : 'Aceptada'
    case 'error':
      return 'Error'
  }
}

export function ListaObservaciones() {
  const { estado, dispatch } = useSesion()
  const { observaciones } = estado.sesion

  return (
    <section className="tarjeta" aria-labelledby="titulo-lista">
      <h2 id="titulo-lista">Observaciones ({observaciones.length})</h2>
      {observaciones.length === 0 ? (
        <EstadoVacio titulo="Aún no hay observaciones">Registra la primera con el formulario.</EstadoVacio>
      ) : (
        <ul className="lista-obs">
          {observaciones.map((o) => (
            <li key={o.id}>
              <button
                type="button"
                className={`obs${estado.seleccionId === o.id ? ' obs--activa' : ''}`}
                aria-pressed={estado.seleccionId === o.id}
                onClick={() => dispatch({ tipo: 'SELECCIONAR', id: o.id })}
              >
                <span
                  className={`obs__icono obs__icono--${o.resultado}`}
                  role="img"
                  aria-label={`Resultado: ${ETIQUETA_RESULTADO[o.resultado]}`}
                >
                  {ICONO_RESULTADO[o.resultado]}
                </span>
                <span className="obs__cuerpo">
                  <span className="obs__titulo">
                    {o.participanteId} · {o.tareaId}
                  </span>
                  <span className="obs__comentario">{o.comentario}</span>
                </span>
                <span className={`obs__estado obs__estado--${o.estado}`}>{textoEstado(o)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Boton onClick={() => dispatch({ tipo: 'SELECCIONAR', id: null })}>+ Nueva observación</Boton>
    </section>
  )
}
