export type Resultado = 'si' | 'con_ayuda' | 'no'
export type Nivel = 'alta' | 'media' | 'baja'
export type Origen = 'gemini' | 'mock'
export type VersionEvaluada = 'inicial' | 'final'

export interface AnalizarObservacionRequest {
  participanteId: string
  perfilParticipante?: string
  tareaId: string
  tareaDescripcion?: string
  resultado: Resultado
  tiempoSegundos: number
  numeroErrores: number
  satisfaccion?: number
  comentario: string
  problemaDetectado?: string
}

export interface AnalisisIA {
  origen: Origen
  historiaUsuario: string
  criteriosAceptacion: string[]
  tareasTecnicas: string[]
  severidad: Nivel
  prioridad: Nivel
  recomendacion: string
}

export interface AnalisisEditable {
  historiaUsuario: string
  criteriosAceptacion: string[]
  tareasTecnicas: string[]
  severidad: Nivel
  prioridad: Nivel
  recomendacion: string
}

/** Una persona del equipo con su rol (por ejemplo «QA / Tester» o «Desarrollador Front»). */
export interface MiembroEquipo {
  rol: string
  nombre: string
}

export interface Proyecto {
  nombre: string
  /** Para qué se evalúa: la pregunta que la evaluación debe responder. */
  objetivo: string
  /** Qué pantallas o funciones se evalúan y cuáles quedan fuera. */
  alcance: string
  /** Integrantes del equipo con su rol. */
  equipo: MiembroEquipo[]
  fechaInicio: string
}

export interface Participante {
  id: string
  perfil: string
}

export interface Tarea {
  id: string
  descripcion: string
  /** Cuándo se considera lograda la tarea (por ejemplo, sin ayuda y en menos de 30 s). */
  criterioExito: string
}

export type EstadoObservacion = 'capturada' | 'cargando' | 'sugerida' | 'editada' | 'error'

export type TipoDecision = 'aceptada' | 'editada' | 'descartada'

/** Decisión del investigador sobre una sugerencia de la IA (queda registrada con su fecha). */
export interface Decision {
  tipo: TipoDecision
  fecha: string
}

export interface Observacion {
  id: string
  participanteId: string
  tareaId: string
  resultado: Resultado
  tiempoSegundos: number
  numeroErrores: number
  satisfaccion?: number
  /** Versión del sistema que se evaluó; si falta se considera la versión final. */
  version?: VersionEvaluada
  comentario: string
  problemaDetectado?: string
  estado: EstadoObservacion
  analisis?: AnalisisIA
  analisisEditado?: AnalisisEditable
  decisiones?: Decision[]
  modificado: boolean
  errorMensaje?: string
  creadaEn: string
}

export interface CategoriaResumen {
  nombre: string
  cantidad: number
}

export interface ResumenIA {
  origen: Origen
  resumen: string
  categorias: CategoriaResumen[]
  prioridades: string[]
  recomendaciones: string[]
}

/** Resumen global generado por la IA y guardado en la sesión para revisarlo y exportarlo. */
export interface ResumenGuardado extends ResumenIA {
  generadoEn: string
  /** Cuántas observaciones tenía la sesión cuando se generó. */
  observaciones: number
  /** true si la persona cambió el texto del resumen. */
  editado: boolean
}

export interface ObservacionResumen {
  participanteId: string
  tareaId: string
  tareaDescripcion?: string
  resultado: Resultado
  tiempoSegundos: number
  numeroErrores: number
  satisfaccion?: number
  comentario: string
  problemaDetectado?: string
  severidad?: Nivel
}

export interface ResumirEvaluacionRequest {
  observaciones: ObservacionResumen[]
}

export interface Sesion {
  resumenIA?: ResumenGuardado
  /** true cuando la sesión se creó con "Cargar ejemplo": son datos de demostración, no resultados reales. */
  demo?: boolean
  proyecto: Proyecto
  participantes: Participante[]
  tareas: Tarea[]
  observaciones: Observacion[]
}
