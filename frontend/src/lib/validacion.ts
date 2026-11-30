import type { Participante, Proyecto, Resultado, Tarea, VersionEvaluada } from '../types/contrato'

export type Errores<K extends string = string> = Partial<Record<K, string>>

export function hayErrores(errores: object): boolean {
  return Object.keys(errores).length > 0
}

export function validarProyecto(p: Proyecto): Errores<keyof Proyecto> {
  const errores: Errores<keyof Proyecto> = {}
  const nombre = p.nombre.trim()
  if (nombre.length < 3 || nombre.length > 80) {
    errores.nombre = 'Escribe el nombre del proyecto (entre 3 y 80 caracteres).'
  }
  if (!p.productOwner.trim()) errores.productOwner = 'Escribe el nombre del Product Owner.'
  if (!p.scrumMaster.trim()) errores.scrumMaster = 'Escribe el nombre del Scrum Master.'
  if (!p.fechaInicio) errores.fechaInicio = 'Selecciona la fecha de inicio.'
  return errores
}

export interface ErroresLista {
  general?: string
  porId: Record<string, string>
}

export function validarParticipantes(lista: Participante[]): ErroresLista {
  const porId: Record<string, string> = {}
  if (lista.length === 0) return { general: 'Agrega al menos un participante.', porId }
  for (const p of lista) {
    if (!p.perfil.trim()) porId[p.id] = 'Describe el perfil del participante.'
  }
  return { porId }
}

export function validarTareas(lista: Tarea[]): ErroresLista {
  const porId: Record<string, string> = {}
  if (lista.length === 0) return { general: 'Agrega al menos una tarea.', porId }
  for (const t of lista) {
    const largo = t.descripcion.trim().length
    if (largo < 5 || largo > 200) porId[t.id] = 'Describe la tarea (entre 5 y 200 caracteres).'
  }
  return { porId }
}

export interface FormularioObservacion {
  participanteId: string
  tareaId: string
  resultado: Resultado | ''
  tiempoSegundos: string
  numeroErrores: string
  satisfaccion: string
  version: VersionEvaluada
  comentario: string
  problemaDetectado: string
}

function enteroEnRango(texto: string, min: number, max: number): boolean {
  if (!/^\d+$/.test(texto.trim())) return false
  const n = Number(texto)
  return n >= min && n <= max
}

export function validarObservacion(f: FormularioObservacion): Errores<keyof FormularioObservacion> {
  const errores: Errores<keyof FormularioObservacion> = {}
  if (!f.participanteId) errores.participanteId = 'Selecciona un participante.'
  if (!f.tareaId) errores.tareaId = 'Selecciona una tarea.'
  if (!f.resultado) errores.resultado = 'Selecciona el resultado.'
  if (!enteroEnRango(f.tiempoSegundos, 0, 3600)) {
    errores.tiempoSegundos = 'Ingresa el tiempo en segundos (0 a 3600).'
  }
  if (!enteroEnRango(f.numeroErrores, 0, 100)) {
    errores.numeroErrores = 'Ingresa el número de errores (0 a 100).'
  }
  if (!enteroEnRango(f.satisfaccion, 1, 5)) {
    errores.satisfaccion = 'Selecciona la satisfacción del participante (1 a 5).'
  }
  const comentario = f.comentario.trim()
  if (comentario.length < 3 || comentario.length > 1000) {
    errores.comentario = 'Escribe un comentario de al menos 3 caracteres.'
  }
  return errores
}
