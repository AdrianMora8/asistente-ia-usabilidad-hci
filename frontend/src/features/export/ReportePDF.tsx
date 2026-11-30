import type { Ref } from 'react'
import { ChipNivel } from '../../components/ui'
import { ETIQUETA_RESULTADO } from '../../lib/etiquetas'
import type { Sesion } from '../../types/contrato'
import { calcularKpis, obtenerHallazgos } from './hallazgos'
import { formatearFechaHora, formatearFechaISO, textoErrores, textoDecisiones } from './formato'

interface Props {
  sesion: Sesion
  ahora: Date
  ref?: Ref<HTMLDivElement>
}

export function ReportePDF({ sesion, ahora, ref }: Props) {
  const { proyecto } = sesion
  const kpis = calcularKpis(sesion)
  const hallazgos = obtenerHallazgos(sesion)

  return (
    <article className="reporte" ref={ref} aria-label="Vista previa del informe en PDF">
      <header className="reporte__cabecera">
        <p className="reporte__eyebrow">Informe de hallazgos de usabilidad</p>
        <h1 className="reporte__titulo">{proyecto.nombre}</h1>
        <p className="reporte__meta">
          Product Owner: {proyecto.productOwner} · Scrum Master: {proyecto.scrumMaster} · Inicio:{' '}
          {formatearFechaISO(proyecto.fechaInicio)} · Generado: {formatearFechaHora(ahora)}
        </p>
      </header>

      {sesion.demo ? (
        <p className="reporte__demo" role="note">
          <strong>Datos de demostración:</strong> este informe se generó con datos de ejemplo, no con resultados
          reales.
        </p>
      ) : null}

      <section className="kpis" aria-label="Indicadores">
        <div className="kpi">
          <span className="kpi__valor">{kpis.totalObservaciones}</span>
          <span className="kpi__etiqueta">Observaciones</span>
        </div>
        <div className="kpi">
          <span className="kpi__valor">{kpis.tasaExito} %</span>
          <span className="kpi__etiqueta">Tasa de éxito</span>
        </div>
        <div className="kpi">
          <span className="kpi__valor">{kpis.tiempoPromedio} s</span>
          <span className="kpi__etiqueta">Tiempo promedio</span>
        </div>
        <div className="kpi">
          <span className="kpi__valor">{kpis.erroresTotales}</span>
          <span className="kpi__etiqueta">Errores totales</span>
        </div>
        <div className="kpi">
          <span className="kpi__valor">
            {kpis.satisfaccionPromedio === null ? 'N/D' : `${kpis.satisfaccionPromedio} / 5`}
          </span>
          <span className="kpi__etiqueta">Satisfacción promedio</span>
        </div>
      </section>

      <p className="reporte__severidades">
        <strong>{kpis.hallazgosRefinados} hallazgos refinados:</strong> {kpis.porSeveridad.alta} de
        severidad alta · {kpis.porSeveridad.media} media · {kpis.porSeveridad.baja} baja
      </p>

      <h2 className="reporte__seccion">Hallazgos</h2>
      {hallazgos.length === 0 ? (
        <p className="reporte__vacio">
          Aún no hay hallazgos refinados. Analiza una observación con IA y acéptala o edítala para
          incluirla aquí.
        </p>
      ) : (
        hallazgos.map((h) => (
          <section key={h.observacion.id} className="hallazgo">
            <header className="hallazgo__cabecera">
              <h3>
                H{h.numero} · {h.observacion.participanteId}-{h.observacion.tareaId}
              </h3>
              <ChipNivel nivel={h.analisis.severidad} prefijo="Severidad" />
              <ChipNivel nivel={h.analisis.prioridad} prefijo="Prioridad" />
            </header>
            <p className="hallazgo__contexto">
              {ETIQUETA_RESULTADO[h.observacion.resultado]} · {h.observacion.tiempoSegundos} s ·{' '}
              {textoErrores(h.observacion.numeroErrores)}
              {h.observacion.satisfaccion !== undefined ? ` · Satisfacción ${h.observacion.satisfaccion}/5` : ''}
              {h.tarea?.descripcion ? ` · ${h.tarea.descripcion}` : ''}
            </p>
            <p className="hallazgo__comentario">"{h.observacion.comentario}"</p>
            <h4>Historia de usuario</h4>
            <p className="hallazgo__historia">{h.analisis.historiaUsuario}</p>
            <h4>Criterios de aceptación</h4>
            <ul>
              {h.analisis.criteriosAceptacion.map((c, i) => (
                <li key={`${i}-${c}`}>{c}</li>
              ))}
            </ul>
            <h4>Tareas técnicas</h4>
            <ul>
              {(h.analisis.tareasTecnicas ?? []).map((t, i) => (
                <li key={`${i}-${t}`}>{t}</li>
              ))}
            </ul>
            <h4>Recomendación</h4>
            <p>{h.analisis.recomendacion}</p>
            <p className="hallazgo__pie">
              Análisis: {h.origen} · {h.revision}
              {h.observacion.decisiones?.length
                ? ` · Decisiones: ${textoDecisiones(h.observacion.decisiones)}`
                : ''}
            </p>
          </section>
        ))
      )}
    </article>
  )
}