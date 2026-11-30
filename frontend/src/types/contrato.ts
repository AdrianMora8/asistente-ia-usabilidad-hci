export type Resultado = 'si' | 'con_ayuda' | 'no'
export type Nivel = 'alta' | 'media' | 'baja'
export type Origen = 'gemini' | 'mock'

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

export interface Proyecto {
  nombre: string
  productOwner: string
  scrumMaster: string
  fechaInicio: string
}

export interface Participante {
  id: string
  perfil: string
}

export interface Tarea {
  id: string
  descripcion: string
}

export type EstadoObservacion = 'capturada' | 'cargando' | 'sugerida' | 'editada' | 'error'

export interface Observacion {
  id: string
  participanteId: string
  tareaId: string
  resultado: Resultado
  tiempoSegundos: number
  numeroErrores: number
  satisfaccion?: number
  comentario: string
  problemaDetectado?: string
  estado: EstadoObservacion
  analisis?: AnalisisIA
  analisisEditado?: AnalisisEditable
  modificado: boolean
  errorMensaje?: string
  creadaEn: string
}

export interface Sesion {
  proyecto: Proyecto
  participantes: Participante[]
  tareas: Tarea[]
  observaciones: Observacion[]
}
