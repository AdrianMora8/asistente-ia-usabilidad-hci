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
  const objetivo = (p.objetivo ?? '').trim()
  if (objetivo.length < 10 || objetivo.length > 300) {
    errores.objetivo = 'Describe el objetivo de la evaluación (entre 10 y 300 caracteres).'
  }
  const alcance = (p.alcance ?? '').trim()
  if (alcance.length < 10 || alcance.length > 300) {
    errores.alcance = 'Indica el alcance: qué se evalúa y qué no (entre 10 y 300 caracteres).'
  }
  const equipo = p.equipo ?? []
  const completos = equipo.filter((m) => m.rol.trim() && m.nombre.trim())
  if (equipo.some((m) => m.nombre.trim() !== '' && m.rol.trim() === '')) {
    errores.equipo = 'Escribe el rol de cada persona que agregaste.'
  } else if (completos.length === 0) {
    errores.equipo = 'Agrega al menos un integrante con su rol y su nombre.'
  }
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

export interface ErroresTareas extends ErroresLista {
  /** Errores del criterio de éxito de cada tarea. */
  criterios: Record<string, string>
}

export function validarTareas(lista: Tarea[]): ErroresTareas {
  const porId: Record<string, string> = {}
  const criterios: Record<string, string> = {}
  if (lista.length === 0) return { general: 'Agrega al menos una tarea.', porId, criterios }
  for (const t of lista) {
    const largo = t.descripcion.trim().length
    if (largo < 5 || largo > 200) porId[t.id] = 'Describe la tarea (entre 5 y 200 caracteres).'
    const exito = (t.criterioExito ?? '').trim().length
    if (exito < 5 || exito > 200) {
      criterios[t.id] = 'Define cuándo se considera lograda la tarea (entre 5 y 200 caracteres).'
    }
  }
  return { porId, criterios }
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
