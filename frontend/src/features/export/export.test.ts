import { estadoDemo, estadoVacio } from '../../state/sesion'
import { calcularKpis, filasBacklog, obtenerHallazgos } from './hallazgos'
import { crearSlug, formatearFechaHora, formatearFechaISO, nombreArchivo, textoErrores } from './formato'
import { generarMarkdown } from './markdown'
import type { Sesion } from '../../types/contrato'

const refinadas = (): Sesion => estadoDemo('refinadas')!.sesion
const sinRefinar = (): Sesion => estadoDemo('obs')!.sesion
const AHORA = new Date(2026, 8, 30, 9, 5)

describe('obtenerHallazgos', () => {
  it('solo incluye observaciones editadas o aceptadas', () => {
    expect(obtenerHallazgos(sinRefinar())).toHaveLength(0)
    expect(obtenerHallazgos(estadoDemo('ia')!.sesion)).toHaveLength(0)
    expect(obtenerHallazgos(estadoDemo('editada')!.sesion)).toHaveLength(1)
    expect(obtenerHallazgos(refinadas())).toHaveLength(3)
  })

  it('ordena por severidad (alta, media, baja) y respeta el orden de registro', () => {
    const ids = obtenerHallazgos(refinadas()).map((h) => h.observacion.id)
    expect(ids).toEqual(['obs-ejemplo-1', 'obs-ejemplo-3', 'obs-ejemplo-2'])
  })

  it('numera desde 1 y resuelve participante, tarea, origen y revisión', () => {
    const [h1, h2, h3] = obtenerHallazgos(refinadas())
    expect([h1.numero, h2.numero, h3.numero]).toEqual([1, 2, 3])
    expect(h1.participante?.perfil).toBe('Estudiante 3er nivel')
    expect(h1.tarea?.id).toBe('T1')
    expect(h1.origen).toBe('Gemini')
    expect(h1.revision).toBe('Editado por el investigador')
    expect(h2.origen).toBe('Simulado')
    expect(h2.revision).toBe('Aceptado por el investigador')
  })
})

describe('calcularKpis', () => {
  it('calcula los indicadores del ejemplo', () => {
    expect(calcularKpis(refinadas())).toEqual({
      totalObservaciones: 3,
      hallazgosRefinados: 3,
      tasaExito: 33,
      tiempoPromedio: 36,
      erroresTotales: 6,
      satisfaccionPromedio: 2.7,
      porSeveridad: { alta: 2, media: 1, baja: 0 },
    })
  })

  it('devuelve ceros con una sesión vacía', () => {
    expect(calcularKpis(estadoVacio().sesion)).toEqual({
      totalObservaciones: 0,
      hallazgosRefinados: 0,
      tasaExito: 0,
      tiempoPromedio: 0,
      erroresTotales: 0,
      satisfaccionPromedio: null,
      porSeveridad: { alta: 0, media: 0, baja: 0 },
    })
  })

  it('promedia la satisfacción ignorando observaciones antiguas sin ese dato', () => {
    const sesion = refinadas()
    sesion.observaciones[2] = { ...sesion.observaciones[2], satisfaccion: undefined }
    expect(calcularKpis(sesion).satisfaccionPromedio).toBe(3.5)
  })

  it('cuenta las observaciones no refinadas en los indicadores generales', () => {
    const k = calcularKpis(sinRefinar())
    expect(k.totalObservaciones).toBe(3)
    expect(k.hallazgosRefinados).toBe(0)
  })
})

describe('formato', () => {
  it('formatea fechas', () => {
    expect(formatearFechaISO('2026-09-26')).toBe('26/09/2026')
    expect(formatearFechaHora(AHORA)).toBe('30/09/2026 09:05')
  })

  it('crea slugs sin acentos ni símbolos', () => {
    expect(crearSlug('Diseño Ágil: ¡Prueba 2!')).toBe('diseno-agil-prueba-2')
    expect(crearSlug('   ')).toBe('proyecto')
  })

  it('arma los nombres de archivo', () => {
    const sesion = refinadas()
    expect(nombreArchivo(sesion, 'md', AHORA)).toBe('sprint-backlog-dashboard-estudiantil-uta-2026-09-30.md')
    expect(nombreArchivo(sesion, 'pdf', AHORA)).toBe('sprint-backlog-dashboard-estudiantil-uta-2026-09-30.pdf')
  })

  it('pluraliza los errores', () => {
    expect(textoErrores(1)).toBe('1 error')
    expect(textoErrores(0)).toBe('0 errores')
    expect(textoErrores(3)).toBe('3 errores')
  })
})

describe('generarMarkdown', () => {
  it('genera el encabezado y el resumen', () => {
    const md = generarMarkdown(refinadas(), AHORA)
    expect(md).toContain('# Sprint Backlog (borrador asistido por IA) — Dashboard Estudiantil UTA')
    expect(md).toContain('- **Product Owner:** Adrián Mora')
    expect(md).toContain('- **Fecha de inicio:** 26/09/2026')
    expect(md).toContain('- **Generado:** 30/09/2026 09:05')
    expect(md).toContain('| Observaciones registradas | 3 |')
    expect(md).toContain('| Tasa de éxito | 33 % |')
    expect(md).toContain('| Tiempo promedio | 36 s |')
    expect(md).toContain('| Severidad alta / media / baja | 2 / 1 / 0 |')
  })

  it('ordena los hallazgos por severidad', () => {
    const md = generarMarkdown(refinadas(), AHORA)
    const h1 = md.indexOf('### H1 · P1-T1 · Severidad alta')
    const h2 = md.indexOf('### H2 · P2-T1 · Severidad alta')
    const h3 = md.indexOf('### H3 · P1-T2 · Severidad media')
    expect(h1).toBeGreaterThan(-1)
    expect(h2).toBeGreaterThan(h1)
    expect(h3).toBeGreaterThan(h2)
  })

  it('usa casillas de tarea para los criterios (compatibles con GitHub Issues)', () => {
    const md = generarMarkdown(refinadas(), AHORA)
    expect(md).toContain('- [ ] El menú se llama "Notas"')
    expect(md).toContain('- [ ] El 90 % de los usuarios lo encuentra al primer intento')
  })

  it('incluye las tareas técnicas como casillas de tarea', () => {
    const md = generarMarkdown(refinadas(), AHORA)
    expect(md).toContain('**Tareas técnicas**')
    expect(md).toContain('- [ ] Renombrar la opción "Rendimiento" a "Notas" en el menú principal')
    expect(md.match(/\*\*Tareas técnicas\*\*/g)).toHaveLength(3)
  })

  it('no falla con análisis guardados antes de existir las tareas técnicas', () => {
    const sesion = refinadas()
    const guardado = sesion.observaciones[0].analisisEditado as unknown as Record<string, unknown>
    delete guardado.tareasTecnicas
    expect(() => generarMarkdown(sesion, AHORA)).not.toThrow()
  })

  it('indica el origen y la revisión del análisis', () => {
    const md = generarMarkdown(refinadas(), AHORA)
    expect(md).toContain('- **Análisis:** Gemini · Editado por el investigador')
    expect(md).toContain('- **Análisis:** Simulado · Aceptado por el investigador')
  })

  it('omite "Problema detectado" cuando no existe', () => {
    const md = generarMarkdown(refinadas(), AHORA)
    expect(md.match(/\*\*Problema detectado:\*\*/g)).toHaveLength(2)
  })

  it('separa los hallazgos con una línea horizontal, sin dejar una al final', () => {
    const md = generarMarkdown(refinadas(), AHORA)
    expect(md.match(/\n---\n/g)).toHaveLength(2)
    expect(md.trimEnd().endsWith('---')).toBe(false)
    expect(md.endsWith('\n')).toBe(true)
  })

  it('muestra un mensaje cuando no hay hallazgos', () => {
    const md = generarMarkdown(sinRefinar(), AHORA)
    expect(md).toContain('## Hallazgos')
    expect(md).toContain('_Aún no hay hallazgos refinados.')
    expect(md).not.toContain('### H1')
  })

  it('genera exactamente la plantilla definida para un hallazgo', () => {
    const sesion = estadoDemo('editada')!.sesion
    expect(generarMarkdown(sesion, AHORA)).toBe(
      [
        '# Sprint Backlog (borrador asistido por IA) — Dashboard Estudiantil UTA',
        '',
        '- **Product Owner:** Adrián Mora',
        '- **Scrum Master:** Equipo HCI',
        '- **Fecha de inicio:** 26/09/2026',
        '- **Generado:** 30/09/2026 09:05',
        '',
        '## Plan de la evaluación',
        '',
        '- **Objetivo:** Comprobar si el estudiante encuentra sus notas, su asistencia y sus tareas sin ayuda.',
        '- **Alcance:** Pantallas de inicio, notas y asistencia del dashboard estudiantil. No incluye el módulo de pagos.',
        '- **Participantes:** P1 (Estudiante 3er nivel), P2 (Estudiante 5to nivel), P3 (Docente)',
        '',
        '| Tarea | Criterio de éxito |',
        '|---|---|',
        '| T1 — Encontrar el promedio de notas del semestre | Lo encuentra sin ayuda en menos de 30 segundos |',
        '| T2 — Consultar el porcentaje de asistencia | Lo encuentra sin ayuda en menos de 40 segundos |',
        '| T3 — Ver las tareas pendientes | Ve la lista sin ayuda y sin errores |',
        '',
        '## Resumen',
        '',
        '| Indicador | Valor |',
        '|---|---|',
        '| Observaciones registradas | 3 |',
        '| Hallazgos refinados | 1 |',
        '| Tasa de éxito | 33 % |',
        '| Tiempo promedio | 36 s |',
        '| Errores totales | 6 |',
        '| Satisfacción promedio | 2.7 / 5 |',
        '| Severidad alta / media / baja | 1 / 0 / 0 |',
        '',
        '## Sprint Backlog priorizado',
        '',
        'Cada hallazgo revisado origina una historia de usuario; el detalle de criterios y tareas técnicas está más abajo.',
        '',
        '| ID | Historia de usuario | Prioridad | Severidad | Tareas técnicas | Origen |',
        '|---|---|---|---|---|---|',
        '| HU-01 | Como estudiante, quiero un menú llamado "Notas", para encontrar mis calificaciones al primer intento. | Alta | Alta | 1 | H1 · P1-T1 |',
        '',
        '## Hallazgos',
        '',
        '### H1 · P1-T1 · Severidad alta',
        '',
        '- **Participante:** P1 (Estudiante 3er nivel)',
        '- **Tarea:** T1 — Encontrar el promedio de notas del semestre',
        '- **Resultado:** Sí · 12 s · 1 error · Satisfacción 4/5',
        '- **Comentario del evaluador:** "Dudó entre "Notas" y "Rendimiento" antes de entrar."',
        '- **Problema detectado:** El nombre del menú no es claro',
        '- **Prioridad:** Alta',
        '- **Análisis:** Gemini · Editado por el investigador',
        '',
        '**Historia de usuario**',
        '',
        '> Como estudiante, quiero un menú llamado "Notas", para encontrar mis calificaciones al primer intento.',
        '',
        '**Criterios de aceptación**',
        '',
        '- [ ] El menú se llama "Notas"',
        '- [ ] El 90 % de los usuarios lo encuentra al primer intento',
        '',
        '**Tareas técnicas**',
        '',
        '- [ ] Renombrar la opción "Rendimiento" a "Notas" en el menú principal',
        '',
        '**Recomendación**',
        '',
        'Renombrar el menú "Rendimiento" a "Notas".',
        '',
      ].join('\n'),
    )
  })
})

describe('Sprint Backlog priorizado', () => {
  it('genera una historia por hallazgo con su identificador y su origen', () => {
    const filas = filasBacklog(refinadas())
    expect(filas).toHaveLength(3)
    expect(filas.map((f) => f.id)).toEqual(expect.arrayContaining(['HU-01', 'HU-02', 'HU-03']))
    expect(filas.every((f) => /^H\d+ · P\d+-T\d+$/.test(f.origen))).toBe(true)
    expect(filas.every((f) => f.tareasTecnicas >= 1)).toBe(true)
  })

  it('ordena de mayor a menor prioridad', () => {
    const orden = { alta: 0, media: 1, baja: 2 }
    const prioridades = filasBacklog(refinadas()).map((f) => orden[f.prioridad])
    expect(prioridades).toEqual([...prioridades].sort((a, b) => a - b))
  })

  it('está vacío si aún no hay hallazgos revisados', () => {
    expect(filasBacklog(sinRefinar())).toEqual([])
  })

  it('el Markdown incluye la tabla solo cuando hay historias', () => {
    expect(generarMarkdown(sinRefinar(), AHORA)).not.toContain('## Sprint Backlog priorizado')
    const md = generarMarkdown(refinadas(), AHORA)
    expect(md).toContain('## Sprint Backlog priorizado')
    expect(md.indexOf('## Sprint Backlog priorizado')).toBeLessThan(md.indexOf('## Hallazgos'))
    expect(md.match(/^\| HU-0\d \|/gm)).toHaveLength(3)
  })

  it('el título y el nombre de archivo hablan de Sprint Backlog', () => {
    expect(generarMarkdown(refinadas(), AHORA)).toContain('# Sprint Backlog (borrador asistido por IA) — ')
    expect(nombreArchivo(refinadas(), 'md', AHORA)).toMatch(/^sprint-backlog-/)
    expect(nombreArchivo(refinadas(), 'pdf', AHORA)).toMatch(/^sprint-backlog-.*\.pdf$/)
  })
})
