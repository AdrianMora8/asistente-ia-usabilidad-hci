import { ETIQUETA_NIVEL, ETIQUETA_RESULTADO } from '../../lib/etiquetas'
import type { Sesion } from '../../types/contrato'
import { calcularKpis, obtenerHallazgos } from './hallazgos'
import { formatearFechaHora, formatearFechaISO, textoDecisiones, textoErrores } from './formato'

export function generarMarkdown(sesion: Sesion, ahora: Date = new Date()): string {
  const { proyecto } = sesion
  const kpis = calcularKpis(sesion)
  const hallazgos = obtenerHallazgos(sesion)

  const lineas: string[] = [
    `# Informe de hallazgos de usabilidad — ${proyecto.nombre}`,
    '',
    `- **Product Owner:** ${proyecto.productOwner}`,
    `- **Scrum Master:** ${proyecto.scrumMaster}`,
    `- **Fecha de inicio:** ${formatearFechaISO(proyecto.fechaInicio)}`,
    `- **Generado:** ${formatearFechaHora(ahora)}`,
    '',
    ...(sesion.demo
      ? ['> **Datos de demostración:** este informe se generó con datos de ejemplo, no con resultados reales.', '']
      : []),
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