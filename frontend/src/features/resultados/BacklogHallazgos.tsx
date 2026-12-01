import { useState } from 'react'
import { Boton, ChipNivel, Spinner } from '../../components/ui'
import { ErrorApi, generarBacklog } from '../../services/api'
import { construirPeticionBacklog, itemsDesdeRespuesta, ordenarBacklog } from '../matrices/backlog'
import { ETIQUETA_DECISION_BACKLOG } from '../matrices/estado'
import type { AccionMatrices, DecisionBacklog, EstadoMatrices } from '../matrices/estado'

interface Props {
  estado: EstadoMatrices
  dispatch: (accion: AccionMatrices) => void
}

export function BacklogHallazgos({ estado, dispatch }: Props) {
  const [carga, setCarga] = useState<'reposo' | 'cargando' | 'error'>('reposo')
  const [mensaje, setMensaje] = useState('')
  const items = ordenarBacklog(estado.backlog ?? [])
  const pedido = construirPeticionBacklog(estado)

  async function generar() {
    if (!pedido) return
    setCarga('cargando')
    try {
      const r = await generarBacklog(pedido)
      dispatch({ tipo: 'BACKLOG_GUARDAR', items: itemsDesdeRespuesta(estado, r, new Date().toISOString()) })
      setCarga('reposo')
    } catch (e) {
      setMensaje(e instanceof ErrorApi ? e.message : 'Ocurrió un error inesperado. Inténtalo de nuevo.')
      setCarga('error')
    }
  }

  const decidir = (codigo: string, decision: DecisionBacklog) => dispatch({ tipo: 'BACKLOG_DECIDIR', codigo, decision })

  return (
    <div className="modulo__bloque">
      <section className="tarjeta" aria-labelledby="titulo-backlog">
        <h2 id="titulo-backlog">Backlog de historias de usuario</h2>
        <p className="texto-suave">
          Una historia por cada problema encontrado, con sus criterios de aceptación y tareas técnicas. La IA las redacta y
          tú decides: acepta o descarta cada una. Las descartadas no se incluyen en la exportación.
        </p>
        <div className="modulo__acciones">
          <Boton variante="ia" onClick={() => void generar()} disabled={!pedido || carga === 'cargando'}>
            {items.length > 0 ? 'Regenerar historias' : 'Generar historias de usuario'}
          </Boton>
          {!pedido ? <span className="texto-suave">No hay problemas registrados para convertir en historias.</span> : null}
        </div>
        {carga === 'cargando' ? (
          <p className="cargando" role="status" aria-live="polite">
            <Spinner /> Redactando las historias…
          </p>
        ) : null}
        {carga === 'error' ? (
          <div className="alerta" role="alert">
            <p>{mensaje}</p>
            <Boton onClick={() => void generar()}>Reintentar</Boton>
          </div>
        ) : null}
      </section>

      {items.map((i) => (
        <article key={i.codigo} className="tarjeta" aria-label={`Historia ${i.codigo}`}>
          <div className="bloque bloque--ia">
            <header className="bloque__cabecera">
              <span className="bloque__etiqueta">
                {i.codigo} · Sugerido por IA
              </span>
              <span className="chip chip--neutro">{i.origen === 'gemini' ? 'Gemini' : 'Simulado'}</span>
              <ChipNivel nivel={i.prioridad} prefijo="Prioridad" />
              <span className="chip chip--neutro">{ETIQUETA_DECISION_BACKLOG[i.decision]}</span>
            </header>
            <p className="bloque__historia">{i.historiaUsuario}</p>
          </div>
          <h3 className="bloque__subtitulo">Criterios de aceptación</h3>
          <ul>
            {i.criteriosAceptacion.map((c, n) => (
              <li key={`${n}-${c}`}>{c}</li>
            ))}
          </ul>
          <h3 className="bloque__subtitulo">Tareas técnicas</h3>
          <ul>
            {i.tareasTecnicas.map((t, n) => (
              <li key={`${n}-${t}`}>{t}</li>
            ))}
          </ul>
          <div className="modulo__acciones">
            <Boton variante="primario" onClick={() => decidir(i.codigo, 'aceptada')} disabled={i.decision === 'aceptada'}>
              Aceptar {i.codigo}
            </Boton>
            <Boton onClick={() => decidir(i.codigo, 'descartada')} disabled={i.decision === 'descartada'}>
              Descartar {i.codigo}
            </Boton>
            {i.decision !== 'pendiente' ? (
              <Boton onClick={() => decidir(i.codigo, 'pendiente')}>Volver a pendiente {i.codigo}</Boton>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  )
}
