export type EstadoTarea = 'pendiente' | 'en_progreso' | 'revision' | 'terminado'

export const ESTADOS_TAREA: EstadoTarea[] = ['pendiente', 'en_progreso', 'revision', 'terminado']

export const ETIQUETA_ESTADO_TAREA: Record<EstadoTarea, string> = {
  pendiente: 'Pendiente',
  en_progreso: 'En progreso',
  revision: 'En revisión',
  terminado: 'Terminado',
}

export type EstadoSprint = 'cerrado' | 'en_curso' | 'planificado'

export const ETIQUETA_ESTADO_SPRINT: Record<EstadoSprint, string> = {
  cerrado: 'Cerrado',
  en_curso: 'En curso',
  planificado: 'Planificado',
}

/** 'git' = las fechas salen del historial de commits; 'planificado' = fechas futuras acordadas. */
export type OrigenFechas = 'git' | 'planificado'

export interface Historia {
  id: string
  codigo: string
  titulo: string
  businessValue: number
  storyPoints: number
  sprintId: string | null
}

export interface Sprint {
  id: string
  nombre: string
  objetivo: string
  inicio: string
  fin: string
  estado: EstadoSprint
  origenFechas: OrigenFechas
}

export interface TareaScrum {
  id: string
  historiaId: string
  sprintId: string
  titulo: string
  responsable: string
  estado: EstadoTarea
}

export interface Retrospectiva {
  sprintId: string
  bien: string[]
  mal: string[]
  acuerdos: string[]
  borrador: boolean
}

/** Notas de la revisión del sprint: qué se demostró y qué dijo el Product Owner. */
export interface Revision {
  sprintId: string
  notas: string
}

export interface EstadoScrum {
  version: 1
  historias: Historia[]
  sprints: Sprint[]
  tareas: TareaScrum[]
  retros: Retrospectiva[]
  revisiones: Revision[]
  /** Explicación del equipo sobre los cambios respecto al cronograma original. */
  notaCronograma: string
}
