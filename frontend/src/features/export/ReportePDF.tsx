import type { Ref } from 'react'
import { ChipNivel } from '../../components/ui'
import { ETIQUETA_NIVEL, ETIQUETA_RESULTADO } from '../../lib/etiquetas'
import type { Sesion } from '../../types/contrato'
import { calcularKpis, filasBacklog, obtenerHallazgos } from './hallazgos'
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
  const backlog = filasBacklog(sesion)

  return (
    <article className="reporte" ref={ref} aria-label="Vista previa del informe en PDF">
      <header className="reporte__cabecera">
        <p className="reporte__eyebrow">Sprint Backlog asistido por IA</p>
        <h1 className="reporte__titulo">{proyecto.nombre}</h1>
        <p className="reporte__meta">
          {(proyecto.equipo ?? [])
            .filter((m) => m.rol.trim() && m.nombre.trim())
            .map((m) => `${m.rol}: ${m.nombre}`)
            .join(' · ')}
          {' · '}Inicio: {formatearFechaISO(proyecto.fechaInicio)} · Generado: {formatearFechaHora(ahora)}
        </p>
      </header>

      <section className="reporte__plan" aria-label="Plan de la evaluación">
        <h2 className="reporte__seccion">Plan de la evaluación</h2>
        {proyecto.objetivo?.trim() ? (
          <p>
            <strong>Objetivo:</strong> {proyecto.objetivo}
          </p>
        ) : null}
        {proyecto.alcance?.trim() ? (
          <p>
            <strong>Alcance:</strong> {proyecto.alcance}
          </p>
        ) : null}
        <ul>
          {sesion.tareas.map((t) => (
            <li key={t.id}>
              {t.id} — {t.descripcion}
              {t.criterioExito?.trim() ? ` · Éxito: ${t.criterioExito}` : ''}
            </li>
          ))}
        </ul>
      </section>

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

      {sesion.resumenIA ? (
        <section aria-label="Resumen asistido por IA">
          <h2 className="reporte__seccion">Resumen asistido por IA</h2>
          <p>{sesion.resumenIA.resumen}</p>
          <h4>Categorías de problemas</h4>
          <ul>
            {sesion.resumenIA.categorias.map((c) => (
              <li key={c.nombre}>
                {c.nombre}: {c.cantidad}
              </li>
            ))}
          </ul>
          <h4>Prioridades</h4>
          <ol>
            {sesion.resumenIA.prioridades.map((x, i) => (
              <li key={`${i}-${x}`}>{x}</li>
            ))}
          </ol>
          <h4>Recomendaciones</h4>
          <ul>
            {sesion.resumenIA.recomendaciones.map((x, i) => (
              <li key={`${i}-${x}`}>{x}</li>
            ))}
          </ul>
          <p className="hallazgo__pie">
            Generado con {sesion.resumenIA.observaciones} observaciones el{' '}
            {formatearFechaHora(new Date(sesion.resumenIA.generadoEn))} · Análisis:{' '}
            {sesion.resumenIA.origen === 'gemini' ? 'Gemini' : 'Simulado'}
            {sesion.resumenIA.editado ? ' · Texto editado por el investigador' : ''}
          </p>
        </section>
      ) : null}

      {backlog.length > 0 ? (
        <section aria-label="Sprint Backlog priorizado">
          <h2 className="reporte__seccion">Sprint Backlog priorizado</h2>
          <table className="reporte__tabla">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Historia de usuario</th>
                <th scope="col">Prioridad</th>
                <th scope="col">Tareas técnicas</th>
                <th scope="col">Origen</th>
              </tr>
            </thead>
            <tbody>
              {backlog.map((f) => (
                <tr key={f.id}>
                  <th scope="row">{f.id}</th>
                  <td>{f.historia}</td>
                  <td>{ETIQUETA_NIVEL[f.prioridad]}</td>
                  <td>{f.tareasTecnicas}</td>
                  <td>{f.origen}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : null}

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