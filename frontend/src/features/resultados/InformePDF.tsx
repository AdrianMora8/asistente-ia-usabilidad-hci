import type { Ref } from 'react'
import { ETIQUETA_SEVERIDAD, HEURISTICAS } from '../matrices/datos'
import type { NivelSeveridad } from '../matrices/datos'
import { ordenarBacklog } from '../matrices/backlog'
import type { EstadoMatrices } from '../matrices/estado'
import { filasTrazabilidad } from '../matrices/seguimiento'
import { formatearFechaHora } from '../export/formato'

interface Props {
  estado: EstadoMatrices
  ahora: Date
  ref?: Ref<HTMLDivElement>
}

/** Informe que se convierte a PDF: resumen, problemas y backlog aceptado o pendiente. */
export function InformePDF({ estado, ahora, ref }: Props) {
  const filas = filasTrazabilidad(estado.heuristica, [])
  const graves = filas.filter((f) => f.hallazgo.severidad >= 3).length
  const items = ordenarBacklog((estado.backlog ?? []).filter((i) => i.decision !== 'descartada'))
  return (
    <article className="reporte" ref={ref} aria-label="Vista previa del informe en PDF">
      <header className="reporte__cabecera">
        <p className="reporte__eyebrow">Revisión de usabilidad y accesibilidad</p>
        <h1 className="reporte__titulo">{estado.sistema.nombre.trim() || 'Sistema evaluado'}</h1>
        <p className="reporte__meta">
          {estado.sistema.url.trim() ? `${estado.sistema.url.trim()} · ` : ''}Generado: {formatearFechaHora(ahora)}
        </p>
      </header>
      {estado.ejemplo ? (
        <p className="reporte__demo" role="note">
          <strong>Ejemplo:</strong> este informe se generó con el ejemplo de AutoSolución, no con una evaluación propia.
        </p>
      ) : null}
      <section className="kpis" aria-label="Indicadores">
        <div className="kpi">
          <span className="kpi__valor">{estado.pantallas?.length ?? 0}</span>
          <span className="kpi__etiqueta">Pantallas</span>
        </div>
        <div className="kpi">
          <span className="kpi__valor">{filas.length}</span>
          <span className="kpi__etiqueta">Problemas</span>
        </div>
        <div className="kpi">
          <span className="kpi__valor">{graves}</span>
          <span className="kpi__etiqueta">Graves (3 o más)</span>
        </div>
        <div className="kpi">
          <span className="kpi__valor">{items.length}</span>
          <span className="kpi__etiqueta">Historias</span>
        </div>
      </section>

      <h2 className="reporte__seccion">Problemas encontrados</h2>
      {filas.length === 0 ? <p className="reporte__vacio">No se encontraron problemas.</p> : null}
      {filas.map(({ codigo, hallazgo: h }) => (
        <section key={h.id} className="hallazgo">
          <p className="hallazgo__cabecera">
            <strong>
              {codigo} · {ETIQUETA_SEVERIDAD[h.severidad as NivelSeveridad]}
            </strong>{' '}
            · H{h.heuristica} {HEURISTICAS.find((x) => x.id === h.heuristica)?.nombre}
            {h.pantalla ? ` · ${h.pantalla}` : ''}
          </p>
          <p>{h.problema}</p>
          {h.evidencia ? <p className="hallazgo__pie">Evidencia: {h.evidencia}</p> : null}
          {h.mejora ? <p className="hallazgo__pie">Mejora: {h.mejora}</p> : null}
        </section>
      ))}

      <h2 className="reporte__seccion">Sprint Backlog</h2>
      {items.length === 0 ? <p className="reporte__vacio">Aún no hay historias de usuario.</p> : null}
      {items.map((i) => (
        <section key={i.codigo} className="hallazgo">
          <p className="hallazgo__cabecera">
            <strong>
              {i.codigo} · Prioridad {i.prioridad}
            </strong>
            {i.decision === 'aceptada' ? ' · Aceptada' : ''}
          </p>
          <p className="hallazgo__historia">{i.historiaUsuario}</p>
          <p className="hallazgo__pie">Criterios de aceptación</p>
          <ul>
            {i.criteriosAceptacion.map((c, n) => (
              <li key={`${n}-${c}`}>{c}</li>
            ))}
          </ul>
          <p className="hallazgo__pie">Tareas técnicas</p>
          <ul>
            {i.tareasTecnicas.map((t, n) => (
              <li key={`${n}-${t}`}>{t}</li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  )
}
