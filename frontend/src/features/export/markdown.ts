import { ETIQUETA_NIVEL, ETIQUETA_RESULTADO } from '../../lib/etiquetas'
import type { ResumenGuardado, Sesion } from '../../types/contrato'
import { calcularKpis, filasBacklog, obtenerHallazgos } from './hallazgos'
import { formatearFechaHora, formatearFechaISO, textoDecisiones, textoErrores } from './formato'

function lineasResumenIA(r: ResumenGuardado): string[] {
  return [
    '## Resumen asistido por IA',
    '',
    r.resumen,
    '',
    '**Categorías de problemas**',
    '',
    ...r.categorias.map((c) => `- ${c.nombre}: ${c.cantidad}`),
    '',
    '**Prioridades**',
    '',
    ...r.prioridades.map((p, i) => `${i + 1}. ${p}`),
    '',
    '**Recomendaciones**',
    '',
    ...r.recomendaciones.map((x) => `- ${x}`),
    '',
    `_Generado con ${r.observaciones} observaciones el ${formatearFechaHora(new Date(r.generadoEn))} · Análisis: ${r.origen === 'gemini' ? 'Gemini' : 'Simulado'}${r.editado ? ' · Texto editado por el investigador' : ''}._`,
    '',
  ]
}

function lineasBacklog(sesion: Sesion): string[] {
  const filas = filasBacklog(sesion)
  if (filas.length === 0) return []
  return [
    '## Sprint Backlog priorizado',
    '',
    'Cada hallazgo revisado origina una historia de usuario; el detalle de criterios y tareas técnicas está más abajo.',
    '',
    '| ID | Historia de usuario | Prioridad | Severidad | Tareas técnicas | Origen |',
    '|---|---|---|---|---|---|',
    ...filas.map(
      (f) =>
        `| ${f.id} | ${f.historia.replace(/\|/g, '\\|')} | ${ETIQUETA_NIVEL[f.prioridad]} | ${ETIQUETA_NIVEL[f.severidad]} | ${f.tareasTecnicas} | ${f.origen} |`,
    ),
    '',
  ]
}

function lineasPlan(sesion: Sesion): string[] {
  const { proyecto } = sesion
  const lineas: string[] = ['## Plan de la evaluación', '']
  if (proyecto.objetivo?.trim()) lineas.push(`- **Objetivo:** ${proyecto.objetivo.trim()}`)
  if (proyecto.alcance?.trim()) lineas.push(`- **Alcance:** ${proyecto.alcance.trim()}`)
  lineas.push(
    `- **Participantes:** ${sesion.participantes.map((p) => `${p.id}${p.perfil ? ` (${p.perfil})` : ''}`).join(', ') || 'sin indicar'}`,
    '',
    '| Tarea | Criterio de éxito |',
    '|---|---|',
    ...sesion.tareas.map((t) => `| ${t.id} — ${t.descripcion} | ${t.criterioExito?.trim() || '—'} |`),
    '',
  )
  return lineas
}

export function generarMarkdown(sesion: Sesion, ahora: Date = new Date()): string {
  const { proyecto } = sesion
  const kpis = calcularKpis(sesion)
  const hallazgos = obtenerHallazgos(sesion)

  const lineas: string[] = [
    `# Sprint Backlog (borrador asistido por IA) — ${proyecto.nombre}`,
    '',
    ...(proyecto.equipo ?? []).filter((m) => m.rol.trim() && m.nombre.trim()).map((m) => `- **${m.rol}:** ${m.nombre}`),
    `- **Fecha de inicio:** ${formatearFechaISO(proyecto.fechaInicio)}`,
    `- **Generado:** ${formatearFechaHora(ahora)}`,
    '',
    ...(sesion.demo
      ? ['> **Datos de demostración:** este informe se generó con datos de ejemplo, no con resultados reales.', '']
      : []),
    ...lineasPlan(sesion),
    '## Resumen',
    '',
    '| Indicador | Valor |',
    '|---|---|',
    `| Observaciones registradas | ${kpis.totalObservaciones} |`,
    `| Hallazgos refinados | ${kpis.hallazgosRefinados} |`,
    `| Tasa de éxito | ${kpis.tasaExito} % |`,
    `| Tiempo promedio | ${kpis.tiempoPromedio} s |`,
    `| Errores totales | ${kpis.erroresTotales} |`,
    `| Satisfacción promedio | ${kpis.satisfaccionPromedio === null ? 'N/D' : `${kpis.satisfaccionPromedio} / 5`} |`,
    `| Severidad alta / media / baja | ${kpis.porSeveridad.alta} / ${kpis.porSeveridad.media} / ${kpis.porSeveridad.baja} |`,
    '',
    ...(sesion.resumenIA ? lineasResumenIA(sesion.resumenIA) : []),
    ...lineasBacklog(sesion),
    '## Hallazgos',
    '',
  ]

  if (hallazgos.length === 0) {
    lineas.push(
      '_Aún no hay hallazgos refinados. Analiza una observación con IA y acéptala o edítala para incluirla aquí._',
    )
  }

  hallazgos.forEach((h, indice) => {
    const o = h.observacion
    lineas.push(
      `### H${h.numero} · ${o.participanteId}-${o.tareaId} · Severidad ${h.analisis.severidad}`,
      '',
      `- **Participante:** ${o.participanteId}${h.participante?.perfil ? ` (${h.participante.perfil})` : ''}`,
      `- **Tarea:** ${o.tareaId}${h.tarea?.descripcion ? ` — ${h.tarea.descripcion}` : ''}`,
      `- **Resultado:** ${ETIQUETA_RESULTADO[o.resultado]} · ${o.tiempoSegundos} s · ${textoErrores(o.numeroErrores)}${o.satisfaccion !== undefined ? ` · Satisfacción ${o.satisfaccion}/5` : ''}`,
      `- **Comentario del evaluador:** "${o.comentario}"`,
    )
    if (o.problemaDetectado) lineas.push(`- **Problema detectado:** ${o.problemaDetectado}`)
    lineas.push(
      `- **Prioridad:** ${ETIQUETA_NIVEL[h.analisis.prioridad]}`,
      `- **Análisis:** ${h.origen} · ${h.revision}`,
      ...(o.decisiones?.length ? [`- **Decisiones:** ${textoDecisiones(o.decisiones)}`] : []),
      '',
      '**Historia de usuario**',
      '',
      `> ${h.analisis.historiaUsuario}`,
      '',
      '**Criterios de aceptación**',
      '',
      ...h.analisis.criteriosAceptacion.map((c) => `- [ ] ${c}`),
      '',
      '**Tareas técnicas**',
      '',
      ...(h.analisis.tareasTecnicas ?? []).map((t) => `- [ ] ${t}`),
      '',
      '**Recomendación**',
      '',
      h.analisis.recomendacion,
    )
    if (indice < hallazgos.length - 1) lineas.push('', '---', '')
  })

  return lineas.join('\n') + '\n'
}