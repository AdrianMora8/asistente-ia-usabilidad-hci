import { formatearFechaHora } from '../export/formato'
import { ordenarBacklog } from './backlog'
import { CRITERIOS, ETIQUETA_SEVERIDAD, HEURISTICAS, PREGUNTAS_RECORRIDO } from './datos'
import type { Criterio, NivelSeveridad } from './datos'
import { ETIQUETA_ESTADO_CRITERIO, pasoConProblemas, resumenAccesibilidad, resumenHeuristica, revisionDe } from './estado'
import type { EstadoMatrices } from './estado'

const celda = (t: string) => (t.trim() === '' ? '—' : t.replace(/\|/g, '\\|').replace(/\r?\n/g, ' '))
const PRINCIPIOS: Criterio['principio'][] = ['Perceptible', 'Operable', 'Comprensible', 'Robusto']

/** Informe en Markdown con las matrices de evaluación y la propuesta de rediseño. */
export function generarMarkdownInforme(estado: EstadoMatrices, ahora: Date, demo = false): string {
  const lineas: string[] = [
    '# Informe de evaluación de usabilidad',
    '',
    `- **Sistema evaluado:** ${estado.sistema.nombre.trim() || 'sin indicar'}${estado.sistema.url.trim() ? ` (${estado.sistema.url.trim()})` : ''}`,
    `- **Generado:** ${formatearFechaHora(ahora)}`,
    '',
  ]
  if (demo) {
    lineas.push('> **Datos de demostración:** la sesión del asistente contiene datos de ejemplo.', '')
  }
  if (estado.ejemplo) {
    lineas.push('> **Ejemplo:** las matrices son el ejemplo precargado de AutoSolución, no una evaluación propia.', '')
  }
  if (estado.pantallas && estado.pantallas.length > 0) {
    lineas.push(
      '## Pantallas analizadas',
      '',
      '| Pantalla | Tipo | Medidas |',
      '|---|---|---|',
      ...estado.pantallas.map(
        (p) =>
          `| ${celda(p.nombre)} | ${{ login: 'Inicio de sesión', formulario: 'Formulario', generica: 'Página' }[p.tipoPagina]} | ${p.medido ? 'Contraste y tamaño de controles' : 'Solo HTML'} |`,
      ),
      '',
    )
  }

  lineas.push(
    '## 1. Matriz de evaluación heurística (Nielsen)',
    '',
    '| Heurística | Problemas | Severidad máxima | Severidad promedio |',
    '|---|---|---|---|',
    ...resumenHeuristica(estado.heuristica).map(
      (f) =>
        `| H${f.id} · ${f.nombre} | ${f.problemas} | ${f.severidadMaxima === null ? '—' : ETIQUETA_SEVERIDAD[f.severidadMaxima as NivelSeveridad]} | ${f.severidadPromedio ?? '—'} |`,
    ),
    '',
  )

  const ordenados = [...estado.heuristica].sort((a, b) => b.severidad - a.severidad)
  if (ordenados.length === 0) {
    lineas.push('_No se registraron problemas heurísticos._', '')
  } else {
    lineas.push(
      '| Heurística | Pantalla | Problema | Severidad | Evidencia | Mejora propuesta |',
      '|---|---|---|---|---|---|',
      ...ordenados.map((h) => {
        const nombre = HEURISTICAS.find((x) => x.id === h.heuristica)?.nombre ?? ''
        return `| H${h.heuristica} · ${nombre} | ${celda(h.pantalla)} | ${celda(h.problema)} | ${ETIQUETA_SEVERIDAD[h.severidad]} | ${celda(h.evidencia)} | ${celda(h.mejora)} |`
      }),
      '',
    )
  }
  lineas.push('_Escala de severidad: 0 no es un problema, 1 cosmético, 2 menor, 3 mayor, 4 catastrófico._', '')

  lineas.push('## 2. Recorrido cognitivo', '')
  if (estado.recorrido.length === 0) {
    lineas.push('_No se evaluaron pasos._', '')
  } else {
    lineas.push(
      `${estado.recorrido.filter(pasoConProblemas).length} de ${estado.recorrido.length} pasos con problemas.`,
      '',
      `| Tarea | Paso | ${PREGUNTAS_RECORRIDO.map((_, i) => `P${i + 1}`).join(' | ')} | Observación |`,
      `|---|---|${PREGUNTAS_RECORRIDO.map(() => '---').join('|')}|---|`,
      ...estado.recorrido.map(
        (p) =>
          `| ${celda(p.tarea)} | ${celda(p.paso)} | ${p.respuestas.map((r) => (r ? 'Sí' : 'No')).join(' | ')} | ${celda(p.observacion)} |`,
      ),
      '',
      ...PREGUNTAS_RECORRIDO.map((p, i) => `- **P${i + 1}:** ${p}`),
      '',
    )
  }

  const cuenta = resumenAccesibilidad(estado)
  lineas.push(
    '## 3. Accesibilidad e inspección por estándares (WCAG 2.2 AA)',
    '',
    `Cumple: ${cuenta.cumple} · Cumple parcialmente: ${cuenta.parcial} · No cumple: ${cuenta.no_cumple} · No aplica: ${cuenta.no_aplica} · Sin revisar: ${cuenta.sin_revisar}.`,
    '',
    '| Principio | Criterio | Estado | Evidencia | Mejora |',
    '|---|---|---|---|---|',
    ...PRINCIPIOS.flatMap((principio) =>
      CRITERIOS.filter((c) => c.principio === principio).map((c) => {
        const r = revisionDe(estado, c.id)
        return `| ${principio} | ${c.codigo} · ${celda(c.nombre)} | ${ETIQUETA_ESTADO_CRITERIO[r.estado]} | ${celda(r.evidencia)} | ${celda(r.mejora)} |`
      }),
    ),
    '',
  )

  lineas.push('## 4. Propuesta de rediseño', '')
  const propuestas = Object.values(estado.propuestas ?? {})
  if (propuestas.length === 0 && estado.propuesta) propuestas.push(estado.propuesta)
  if (propuestas.length === 0) {
    lineas.push('_Aún no se generó una propuesta de interfaz._', '')
  } else {
    for (const p of propuestas) {
      lineas.push(
        `**${p.prototipo.titulo}**${p.pantalla ? ` (${p.pantalla})` : ''} · Análisis: ${p.origen === 'gemini' ? 'Gemini' : 'Simulado'} · ${formatearFechaHora(new Date(p.generadaEn))}`,
        '',
        p.resumen,
        '',
        '| Problema detectado | Cambio en la interfaz | Principio |',
        '|---|---|---|',
        ...p.cambios.map((c) => `| ${celda(c.problema)} | ${celda(c.cambio)} | ${celda(c.principio)} |`),
        '',
      )
    }
    lineas.push('_Los prototipos son pantallas estáticas de referencia y se descargan aparte como archivos HTML._', '')
  }
  const historias = ordenarBacklog((estado.backlog ?? []).filter((i) => i.decision !== 'descartada'))
  if (historias.length > 0) {
    lineas.push('## 5. Backlog de historias de usuario', '')
    for (const i of historias) {
      lineas.push(
        `### ${i.codigo} · Prioridad ${i.prioridad}${i.decision === 'aceptada' ? ' · Aceptada' : ''}`,
        '',
        i.historiaUsuario,
        '',
        '**Criterios de aceptación**',
        ...i.criteriosAceptacion.map((c) => `- ${c}`),
        '',
        '**Tareas técnicas**',
        ...i.tareasTecnicas.map((t) => `- ${t}`),
        '',
      )
    }
  }
  return lineas.join('\n')
}
