import { formatearFechaHora, formatearFechaISO } from '../export/formato'
import { PLAN_ORIGINAL } from './datos'
import { cociente, historiasPriorizadas, progresoSprint } from './estado'
import { ETIQUETA_ESTADO_SPRINT, ETIQUETA_ESTADO_TAREA } from './tipos'
import type { EstadoScrum } from './tipos'

const celda = (t: string) => (t.trim() === '' ? '—' : t.replace(/\|/g, '\\|').replace(/\r?\n/g, ' '))

function fechas(inicio: string, fin: string): string {
  return inicio === fin ? formatearFechaISO(inicio) : `${formatearFechaISO(inicio)} al ${formatearFechaISO(fin)}`
}

/** Evidencia de SCRUM en Markdown: Product Backlog, Sprint Backlog de cada sprint, revisiones y retrospectivas. */
export function generarMarkdownScrum(estado: EstadoScrum, ahora: Date): string {
  const nombreSprint = (id: string | null) => estado.sprints.find((s) => s.id === id)?.nombre ?? 'Sin sprint'
  const lineas: string[] = [
    '# Evidencia de SCRUM: Product Backlog y Sprint Backlog',
    '',
    `Generado: ${formatearFechaHora(ahora)}`,
    '',
    '## Product Backlog (priorizado por cociente de decisión = Business Value / Story Points)',
    '',
    '| Código | Historia de usuario | BV | SP | Cociente | Sprint |',
    '|---|---|---|---|---|---|',
    ...historiasPriorizadas(estado.historias).map(
      (h) =>
        `| ${h.codigo} | ${celda(h.titulo)} | ${h.businessValue} | ${h.storyPoints} | ${cociente(h).toFixed(2)} | ${nombreSprint(h.sprintId)} |`,
    ),
    '',
    '## Sprints',
    '',
    '| Sprint | Fechas | Origen de las fechas | Estado | Avance | Objetivo |',
    '|---|---|---|---|---|---|',
    ...estado.sprints.map((s) => {
      const p = progresoSprint(estado.tareas, s.id)
      return `| ${s.nombre} | ${fechas(s.inicio, s.fin)} | ${s.origenFechas === 'git' ? 'Commits de Git' : 'Planificadas'} | ${ETIQUETA_ESTADO_SPRINT[s.estado]} | ${p.terminadas} de ${p.total} (${p.porcentaje} %) | ${celda(s.objetivo)} |`
    }),
    '',
  ]

  for (const s of estado.sprints) {
    const tareas = estado.tareas.filter((t) => t.sprintId === s.id)
    const revision = estado.revisiones.find((r) => r.sprintId === s.id)?.notas.trim()
    const retro = estado.retros.find((r) => r.sprintId === s.id)
    lineas.push(`## Sprint Backlog: ${s.nombre} (${fechas(s.inicio, s.fin)})`, '', `**Objetivo:** ${s.objetivo}`, '')
    if (tareas.length === 0) {
      lineas.push('_Sin tareas registradas._', '')
    } else {
      lineas.push(
        '| Tarea | Historia | Responsable | Estado |',
        '|---|---|---|---|',
        ...tareas.map((t) => {
          const hu = estado.historias.find((h) => h.id === t.historiaId)?.codigo ?? t.historiaId
          return `| ${celda(t.titulo)} | ${hu} | ${celda(t.responsable)} | ${ETIQUETA_ESTADO_TAREA[t.estado]} |`
        }),
        '',
      )
    }
    lineas.push(`**Revisión del sprint:** ${revision || '_Sin notas registradas._'}`, '')
    if (retro) {
      lineas.push(
        `**Retrospectiva${retro.borrador ? ' (borrador por confirmar por el equipo)' : ''}:**`,
        '',
        ...(retro.bien.length ? ['Salió bien:', ...retro.bien.map((x) => `- ${x}`), ''] : []),
        ...(retro.mal.length ? ['Salió mal:', ...retro.mal.map((x) => `- ${x}`), ''] : []),
        ...(retro.acuerdos.length ? ['Acuerdos:', ...retro.acuerdos.map((x) => `- ${x}`), ''] : []),
      )
    }
  }

  lineas.push(
    '## Cronograma: plan de la guía frente a lo registrado',
    '',
    '| Sprint de la guía | Semanas | Fechas | Enfoque |',
    '|---|---|---|---|',
    ...PLAN_ORIGINAL.map((p) => `| ${p.sprint} | ${p.semanas} | ${p.fechas} | ${p.foco} |`),
    '',
    `El plan de la guía tiene ${PLAN_ORIGINAL.length} sprints; el equipo registró ${estado.sprints.length}.`,
    '',
    `**Explicación del equipo:** ${estado.notaCronograma.trim() || '_Sin explicación registrada._'}`,
    '',
  )
  return lineas.join('\n')
}
