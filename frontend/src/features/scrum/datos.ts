import type { EstadoScrum, EstadoTarea, Historia, Sprint, TareaScrum } from './tipos'

/**
 * Datos iniciales del módulo SCRUM.
 *
 * - Sprints 1 a 4: las fechas son las de los commits del repositorio (14/09, 27/09 y 28/09 de 2026).
 *   Los responsables de cada tarea son los autores reales de esos commits.
 * - Sprints 5 y 6: planificación futura (25/11 al 02/12 de 2026), todavía sin responsables asignados.
 * - Los valores de Business Value y Story Points de HU11 a HU16 son una propuesta que el equipo debe confirmar.
 */

export const EQUIPO = ['Adrián', 'Cristian', 'Matius', 'Sebas', 'Oscar'] as const

function historia(
  n: number,
  titulo: string,
  businessValue: number,
  storyPoints: number,
  sprint: number | null,
): Historia {
  const codigo = `HU${String(n).padStart(2, '0')}`
  return { id: codigo, codigo, titulo, businessValue, storyPoints, sprintId: sprint === null ? null : `sprint-${sprint}` }
}

const HISTORIAS: Historia[] = [
  historia(1, 'Registrar una observación de prueba en un formulario digital', 9, 3, 2),
  historia(2, 'Enviar una observación al asistente IA y recibir una historia de usuario sugerida', 10, 5, 3),
  historia(3, 'Mostrar las sugerencias de la IA diferenciadas del contenido humano', 7, 2, 3),
  historia(4, 'Editar libremente cualquier campo generado por la IA antes de guardarlo', 9, 3, 3),
  historia(5, 'Ver un estado de "cargando" mientras la IA procesa la observación', 5, 1, 2),
  historia(6, 'Seguir funcionando con una respuesta simulada si la API de IA falla', 8, 3, 3),
  historia(7, 'Exportar los hallazgos refinados a Markdown', 8, 3, 4),
  historia(8, 'Exportar un reporte en PDF con formato profesional y KPIs', 7, 3, 4),
  historia(9, 'Configurar el plan de prueba (proyecto, participantes, guion) en un wizard', 6, 5, 2),
  historia(10, 'Ver el listado de observaciones registradas en la sesión', 6, 2, 2),
  historia(11, 'Registrar la satisfacción del participante en cada observación', 8, 2, 5),
  historia(12, 'Visualizar un dashboard de resultados con filtros', 8, 3, 5),
  historia(13, 'Gestionar backlog, sprints, tablero y retrospectiva en la aplicación', 7, 5, 5),
  historia(14, 'Evaluar la usabilidad con heurísticas de Nielsen y el cuestionario SUS', 8, 5, 6),
  historia(15, 'Documentar el proyecto en el informe final y prepararlo para la presentación', 9, 5, 6),
  historia(16, 'Revisar accesibilidad y diseño adaptativo del frontend', 6, 3, 5),
]

const SPRINTS: Sprint[] = [
  {
    id: 'sprint-1',
    nombre: 'Sprint 1',
    objetivo: 'Repositorio y flujo de trabajo listos, backlog priorizado y wireframes Lo-Fi.',
    inicio: '2026-09-14',
    fin: '2026-09-14',
    estado: 'cerrado',
    origenFechas: 'git',
  },
  {
    id: 'sprint-2',
    nombre: 'Sprint 2',
    objetivo: 'Backend NestJS con el endpoint de IA, el prompt restrictivo y la síntesis simulada.',
    inicio: '2026-09-27',
    fin: '2026-09-27',
    estado: 'cerrado',
    origenFechas: 'git',
  },
  {
    id: 'sprint-3',
    nombre: 'Sprint 3',
    objetivo: 'Frontend React: wizard, observaciones, sugerencia de IA editable y prototipos Mid/Hi-Fi.',
    inicio: '2026-09-27',
    fin: '2026-09-27',
    estado: 'cerrado',
    origenFechas: 'git',
  },
  {
    id: 'sprint-4',
    nombre: 'Sprint 4',
    objetivo: 'Exportación a Markdown y PDF, pruebas de integración y verificación final.',
    inicio: '2026-09-27',
    fin: '2026-09-28',
    estado: 'cerrado',
    origenFechas: 'git',
  },
  {
    id: 'sprint-5',
    nombre: 'Sprint 5',
    objetivo: 'Cerrar los módulos del integrador: satisfacción, dashboard, SCRUM y accesibilidad.',
    inicio: '2026-11-25',
    fin: '2026-11-29',
    estado: 'en_curso',
    origenFechas: 'planificado',
  },
  {
    id: 'sprint-6',
    nombre: 'Sprint 6',
    objetivo: 'Evaluación con usuarios (heurística y SUS), informe final y presentación.',
    inicio: '2026-11-30',
    fin: '2026-12-02',
    estado: 'planificado',
    origenFechas: 'planificado',
  },
]

let contador = 0
function tarea(
  sprint: number,
  historiaId: string,
  titulo: string,
  responsable: string,
  estado: EstadoTarea,
): TareaScrum {
  contador += 1
  return {
    id: `t${String(contador).padStart(2, '0')}`,
    historiaId,
    sprintId: `sprint-${sprint}`,
    titulo,
    responsable,
    estado,
  }
}

function crearTareas(): TareaScrum[] {
  contador = 0
  return [
    tarea(1, 'HU09', 'Definir convenciones de commits, ramas y PRs', 'Adrián', 'terminado'),
    tarea(1, 'HU09', 'Redactar el backlog del Sprint 1', 'Adrián', 'terminado'),
    tarea(1, 'HU01', 'Mapear la plantilla de observación al modelo de datos', 'Adrián', 'terminado'),
    tarea(1, 'HU10', 'Dibujar los wireframes Lo-Fi del módulo de observaciones', 'Adrián', 'terminado'),
    tarea(1, 'HU02', 'Priorizar el backlog de producto con Business Value y Story Points', 'Adrián', 'terminado'),

    tarea(2, 'HU02', 'Crear el proyecto NestJS y los tipos y DTO de la observación', 'Cristian', 'terminado'),
    tarea(2, 'HU02', 'Escribir el prompt del sistema y el servicio de Gemini', 'Cristian', 'terminado'),
    tarea(2, 'HU06', 'Implementar la síntesis simulada por palabras clave', 'Cristian', 'terminado'),
    tarea(2, 'HU02', 'Crear el servicio de análisis, el controlador y el módulo de IA', 'Cristian', 'terminado'),
    tarea(2, 'HU02', 'Pruebas unitarias y e2e del endpoint de análisis', 'Cristian', 'terminado'),

    tarea(3, 'HU09', 'Crear el proyecto React y el wizard de configuración', 'Matius', 'terminado'),
    tarea(3, 'HU01', 'Formulario y lista de observaciones', 'Matius', 'terminado'),
    tarea(3, 'HU04', 'Detalle de la observación y edición del análisis de IA', 'Matius', 'terminado'),
    tarea(3, 'HU03', 'Estilos base y diferenciación visual IA / humano', 'Matius', 'terminado'),
    tarea(3, 'HU05', 'Estado de carga y manejo de errores del análisis', 'Matius', 'terminado'),
    tarea(3, 'HU10', 'Prototipos Mid-Fi y Hi-Fi del flujo', 'Matius', 'terminado'),

    tarea(4, 'HU07', 'Generador de Markdown de los hallazgos', 'Sebas', 'terminado'),
    tarea(4, 'HU08', 'Reporte PDF con KPIs y utilidades de descarga', 'Sebas', 'terminado'),
    tarea(4, 'HU07', 'Panel de exportación y pruebas', 'Sebas', 'terminado'),
    tarea(4, 'HU08', 'Plan y resultados de las pruebas de integración', 'Sebas', 'terminado'),
    tarea(4, 'HU02', 'Modelos de respaldo de Gemini y corrección del scroll en móvil', 'Adrián', 'terminado'),
    tarea(4, 'HU08', 'Integrar los PR de los sprints 2, 3 y 4 en develop', 'Oscar', 'terminado'),

    tarea(5, 'HU11', 'Campo de satisfacción: formulario, backend, KPI y exportaciones', '', 'terminado'),
    tarea(5, 'HU12', 'Pestaña Dashboard con filtros, barras y desempeño por tarea', '', 'terminado'),
    tarea(5, 'HU13', 'Módulo SCRUM: backlog, tablero y retrospectiva', '', 'revision'),
    tarea(5, 'HU13', 'Revisión del sprint y nota sobre el cronograma', '', 'terminado'),
    tarea(5, 'HU16', 'Revisar accesibilidad (contraste, teclado, aria-live) y responsive', '', 'terminado'),
    tarea(5, 'HU01', 'Editar y eliminar observaciones guardadas (hallazgo H3)', '', 'terminado'),
    tarea(5, 'HU02', 'Tareas técnicas, descarte de sugerencias y registro de decisiones', '', 'terminado'),
    tarea(5, 'HU02', 'Resumen global de la evaluación con IA', '', 'terminado'),
    tarea(5, 'HU14', 'Módulo de evaluación SUS y comparación inicial / final', '', 'terminado'),
    tarea(5, 'HU15', 'Datos de demostración, README y documento de arquitectura', '', 'terminado'),
    tarea(5, 'HU02', 'Probar la IA con una clave real de Gemini', '', 'pendiente'),
    tarea(5, 'HU15', 'Confirmar integrantes y usuarios de GitHub en el README', '', 'pendiente'),

    tarea(6, 'HU14', 'Aplicar el cuestionario SUS a 3–5 participantes', '', 'pendiente'),
    tarea(6, 'HU14', 'Realizar la evaluación heurística de Nielsen', '', 'pendiente'),
    tarea(6, 'HU15', 'Redactar el informe final (11 secciones del integrador)', '', 'pendiente'),
    tarea(6, 'HU15', 'Ensayar la demostración y preparar la presentación', '', 'pendiente'),
  ]
}

/** Cronograma de la guía del proyecto integrador (semanas 10 a 16 del plan académico 2026). */
export const PLAN_ORIGINAL = [
  { sprint: 'Sprint 1', semanas: '10–11', fechas: '12/10 al 23/10/2026', foco: 'Diagnóstico, requisitos, backlog y diseño inicial' },
  { sprint: 'Sprint 2', semanas: '12–13', fechas: '26/10 al 06/11/2026', foco: 'Prototipado, rediseño e inicio de implementación' },
  { sprint: 'Sprint 3', semanas: '14–15', fechas: '09/11 al 20/11/2026', foco: 'Implementación funcional, integración de IA y pruebas' },
  { sprint: 'Sprint 4', semanas: '16', fechas: '23/11 al 27/11/2026', foco: 'Evaluación, correcciones, validación y presentación' },
] as const

export function crearEstadoScrum(): EstadoScrum {
  return {
    version: 1,
    historias: HISTORIAS.map((h) => ({ ...h })),
    sprints: SPRINTS.map((s) => ({ ...s })),
    tareas: crearTareas(),
    revisiones: [],
    notaCronograma: '',
    retros: [
      {
        sprintId: 'sprint-4',
        bien: [
          'Cada funcionalidad se integró con un pull request numerado hacia develop.',
          'Quedaron pruebas automatizadas del backend y del frontend en verde.',
        ],
        mal: [
          'El desarrollo se concentró en pocos días: 36 de 46 commits son del 27/09 y no se repartió por semanas.',
        ],
        acuerdos: ['Planificar los sprints con fechas por semana y registrar el avance al menos cada 2 o 3 días.'],
        borrador: true,
      },
    ],
  }
}
