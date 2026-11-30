import { crearEstadoScrum } from './datos'
import { ESTADOS_TAREA } from './tipos'
import type { EstadoScrum, EstadoTarea, Historia, Retrospectiva, Revision, TareaScrum } from './tipos'

export const CLAVE_SCRUM = 'usabilidad.scrum.v1'

export type AccionScrum =
  | { tipo: 'HISTORIA_GUARDAR'; historia: Historia }
  | { tipo: 'HISTORIA_ELIMINAR'; id: string }
  | { tipo: 'TAREA_AGREGAR'; tarea: TareaScrum }
  | { tipo: 'TAREA_MOVER'; id: string; estado: EstadoTarea }
  | { tipo: 'TAREA_ELIMINAR'; id: string }
  | { tipo: 'RETRO_GUARDAR'; retro: Retrospectiva }
  | { tipo: 'REVISION_GUARDAR'; revision: Revision }
  | { tipo: 'CRONOGRAMA_GUARDAR'; nota: string }
  | { tipo: 'RESTABLECER' }

export function reducerScrum(estado: EstadoScrum, accion: AccionScrum): EstadoScrum {
  switch (accion.tipo) {
    case 'HISTORIA_GUARDAR': {
      const existe = estado.historias.some((h) => h.id === accion.historia.id)
      return {
        ...estado,
        historias: existe
          ? estado.historias.map((h) => (h.id === accion.historia.id ? accion.historia : h))
          : [...estado.historias, accion.historia],
      }
    }
    case 'HISTORIA_ELIMINAR':
      return {
        ...estado,
        historias: estado.historias.filter((h) => h.id !== accion.id),
        tareas: estado.tareas.filter((t) => t.historiaId !== accion.id),
      }
    case 'TAREA_AGREGAR':
      return { ...estado, tareas: [...estado.tareas, accion.tarea] }
    case 'TAREA_MOVER':
      return {
        ...estado,
        tareas: estado.tareas.map((t) => (t.id === accion.id ? { ...t, estado: accion.estado } : t)),
      }
    case 'TAREA_ELIMINAR':
      return { ...estado, tareas: estado.tareas.filter((t) => t.id !== accion.id) }
    case 'RETRO_GUARDAR': {
      const existe = estado.retros.some((r) => r.sprintId === accion.retro.sprintId)
      return {
        ...estado,
        retros: existe
          ? estado.retros.map((r) => (r.sprintId === accion.retro.sprintId ? accion.retro : r))
          : [...estado.retros, accion.retro],
      }
    }
    case 'REVISION_GUARDAR': {
      const existe = estado.revisiones.some((r) => r.sprintId === accion.revision.sprintId)
      return {
        ...estado,
        revisiones: existe
          ? estado.revisiones.map((r) => (r.sprintId === accion.revision.sprintId ? accion.revision : r))
          : [...estado.revisiones, accion.revision],
      }
    }
    case 'CRONOGRAMA_GUARDAR':
      return { ...estado, notaCronograma: accion.nota }
    case 'RESTABLECER':
      return crearEstadoScrum()
  }
}

export function cociente(h: Pick<Historia, 'businessValue' | 'storyPoints'>): number {
  return h.storyPoints === 0 ? 0 : Math.round((h.businessValue / h.storyPoints) * 100) / 100
}

/** Mayor cociente de decisión primero; a igual cociente, por código. */
export function historiasPriorizadas(historias: Historia[]): Historia[] {
  return [...historias].sort((a, b) => cociente(b) - cociente(a) || a.codigo.localeCompare(b.codigo))
}

export function siguienteCodigoHistoria(historias: Historia[]): string {
  const mayor = historias.reduce((max, h) => Math.max(max, Number(h.codigo.replace(/\D/g, '')) || 0), 0)
  return `HU${String(mayor + 1).padStart(2, '0')}`
}

export function siguienteIdTarea(tareas: TareaScrum[]): string {
  const mayor = tareas.reduce((max, t) => Math.max(max, Number(t.id.replace(/\D/g, '')) || 0), 0)
  return `t${String(mayor + 1).padStart(2, '0')}`
}

export interface Progreso {
  total: number
  terminadas: number
  porcentaje: number
}

export function progresoSprint(tareas: TareaScrum[], sprintId: string): Progreso {
  const delSprint = tareas.filter((t) => t.sprintId === sprintId)
  const terminadas = delSprint.filter((t) => t.estado === 'terminado').length
  return {
    total: delSprint.length,
    terminadas,
    porcentaje: delSprint.length === 0 ? 0 : Math.round((terminadas / delSprint.length) * 100),
  }
}

export function estadoVecino(estado: EstadoTarea, direccion: -1 | 1): EstadoTarea | null {
  return ESTADOS_TAREA[ESTADOS_TAREA.indexOf(estado) + direccion] ?? null
}

function esEstadoValido(valor: unknown): valor is EstadoScrum {
  if (typeof valor !== 'object' || valor === null) return false
  const v = valor as Partial<EstadoScrum>
  return (
    v.version === 1 &&
    Array.isArray(v.historias) &&
    Array.isArray(v.sprints) &&
    v.sprints.length > 0 &&
    Array.isArray(v.tareas) &&
    Array.isArray(v.retros)
  )
}

export function cargarScrum(): EstadoScrum {
  try {
    const crudo = localStorage.getItem(CLAVE_SCRUM)
    if (crudo) {
      const valor: unknown = JSON.parse(crudo)
      if (esEstadoValido(valor)) {
        // Los datos guardados antes de existir la revisión y la nota de cronograma no traen esos campos.
        const guardado = valor as Partial<EstadoScrum> & EstadoScrum
        return {
          ...valor,
          revisiones: Array.isArray(guardado.revisiones) ? guardado.revisiones : [],
          notaCronograma: typeof guardado.notaCronograma === 'string' ? guardado.notaCronograma : '',
        }
      }
    }
  } catch {
    /* sin acceso al almacenamiento o datos dañados: se usan los datos iniciales */
  }
  return crearEstadoScrum()
}

export function guardarScrum(estado: EstadoScrum): void {
  try {
    localStorage.setItem(CLAVE_SCRUM, JSON.stringify(estado))
  } catch {
    /* sin acceso al almacenamiento: la sesión sigue funcionando en memoria */
  }
}

export type EstadoHistoriaEnSprint = 'entregada' | 'en_curso' | 'pendiente'

export interface FilaHistoriaSprint {
  historia: Historia
  terminadas: number
  total: number
  estado: EstadoHistoriaEnSprint
}

export interface ResumenRevision {
  progreso: Progreso
  entregadas: TareaScrum[]
  pendientes: TareaScrum[]
  historias: FilaHistoriaSprint[]
}

/** Qué se entregó y qué quedó pendiente en un sprint, calculado a partir de las tareas del tablero. */
export function resumenRevision(estado: EstadoScrum, sprintId: string): ResumenRevision {
  const delSprint = estado.tareas.filter((t) => t.sprintId === sprintId)
  const historias: FilaHistoriaSprint[] = []
  for (const historia of estado.historias) {
    const suyas = delSprint.filter((t) => t.historiaId === historia.id)
    if (suyas.length === 0) continue
    const terminadas = suyas.filter((t) => t.estado === 'terminado').length
    historias.push({
      historia,
      terminadas,
      total: suyas.length,
      estado: terminadas === suyas.length ? 'entregada' : terminadas > 0 ? 'en_curso' : 'pendiente',
    })
  }
  return {
    progreso: progresoSprint(estado.tareas, sprintId),
    entregadas: delSprint.filter((t) => t.estado === 'terminado'),
    pendientes: delSprint.filter((t) => t.estado !== 'terminado'),
    historias,
  }
}
