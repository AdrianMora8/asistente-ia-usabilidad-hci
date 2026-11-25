import { crearEstadoScrum } from './datos'
import { ESTADOS_TAREA } from './tipos'
import type { EstadoScrum, EstadoTarea, Historia, Retrospectiva, TareaScrum } from './tipos'

export const CLAVE_SCRUM = 'usabilidad.scrum.v1'

export type AccionScrum =
  | { tipo: 'HISTORIA_GUARDAR'; historia: Historia }
  | { tipo: 'HISTORIA_ELIMINAR'; id: string }
  | { tipo: 'TAREA_AGREGAR'; tarea: TareaScrum }
  | { tipo: 'TAREA_MOVER'; id: string; estado: EstadoTarea }
  | { tipo: 'TAREA_ELIMINAR'; id: string }
  | { tipo: 'RETRO_GUARDAR'; retro: Retrospectiva }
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
      if (esEstadoValido(valor)) return valor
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
