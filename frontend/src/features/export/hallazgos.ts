import type { AnalisisEditable, Nivel, Observacion, Participante, Sesion, Tarea } from '../../types/contrato'

export interface Hallazgo {
  numero: number
  observacion: Observacion
  participante?: Participante
  tarea?: Tarea
  analisis: AnalisisEditable
  origen: 'Gemini' | 'Simulado' | 'Manual'
  revision: 'Editado por el investigador' | 'Aceptado por el investigador'
}

export interface Kpis {
  totalObservaciones: number
  hallazgosRefinados: number
  tasaExito: number
  tiempoPromedio: number
  erroresTotales: number
  satisfaccionPromedio: number | null
  porSeveridad: Record<Nivel, number>
}

const ORDEN_SEVERIDAD: Record<Nivel, number> = { alta: 0, media: 1, baja: 2 }

export function obtenerHallazgos(sesion: Sesion): Hallazgo[] {
  return sesion.observaciones
    .map((observacion, indice) => ({ observacion, indice }))
    .filter(({ observacion }) => observacion.estado === 'editada' && observacion.analisisEditado)
    .sort(
      (a, b) =>
        ORDEN_SEVERIDAD[a.observacion.analisisEditado!.severidad] -
          ORDEN_SEVERIDAD[b.observacion.analisisEditado!.severidad] || a.indice - b.indice,
    )
    .map(({ observacion }, posicion) => ({
      numero: posicion + 1,
      observacion,
      participante: sesion.participantes.find((p) => p.id === observacion.participanteId),
      tarea: sesion.tareas.find((t) => t.id === observacion.tareaId),
      analisis: observacion.analisisEditado!,
      origen: observacion.analisis
        ? observacion.analisis.origen === 'gemini'
          ? 'Gemini'
          : 'Simulado'
        : 'Manual',
      revision: observacion.modificado ? 'Editado por el investigador' : 'Aceptado por el investigador',
    }))
}

export function calcularKpis(sesion: Sesion): Kpis {
  const observaciones = sesion.observaciones
  const total = observaciones.length
  const exitosas = observaciones.filter((o) => o.resultado === 'si').length
  const sumaTiempo = observaciones.reduce((suma, o) => suma + o.tiempoSegundos, 0)
  const porSeveridad: Record<Nivel, number> = { alta: 0, media: 0, baja: 0 }
  const hallazgos = obtenerHallazgos(sesion)
  for (const h of hallazgos) porSeveridad[h.analisis.severidad] += 1

  const conSatisfaccion = observaciones.filter((o) => o.satisfaccion !== undefined)
  const satisfaccionPromedio =
    conSatisfaccion.length === 0
      ? null
      : Math.round((conSatisfaccion.reduce((suma, o) => suma + (o.satisfaccion ?? 0), 0) / conSatisfaccion.length) * 10) / 10

  return {
    totalObservaciones: total,
    hallazgosRefinados: hallazgos.length,
    tasaExito: total === 0 ? 0 : Math.round((exitosas / total) * 100),
    tiempoPromedio: total === 0 ? 0 : Math.round(sumaTiempo / total),
    erroresTotales: observaciones.reduce((suma, o) => suma + o.numeroErrores, 0),
    satisfaccionPromedio,
    porSeveridad,
  }
}

export interface FilaBacklog {
  id: string
  historia: string
  prioridad: Nivel
  severidad: Nivel
  tareasTecnicas: number
  /** Hallazgo del que nace la historia, por ejemplo "H1 · P1-T1". */
  origen: string
}

/** Sprint Backlog priorizado: una historia por hallazgo revisado, de mayor a menor prioridad. */
export function filasBacklog(sesion: Sesion): FilaBacklog[] {
  return obtenerHallazgos(sesion)
    .map((h) => ({
      id: `HU-${String(h.numero).padStart(2, '0')}`,
      historia: h.analisis.historiaUsuario,
      prioridad: h.analisis.prioridad,
      severidad: h.analisis.severidad,
      tareasTecnicas: (h.analisis.tareasTecnicas ?? []).length,
      origen: `H${h.numero} · ${h.observacion.participanteId}-${h.observacion.tareaId}`,
      numero: h.numero,
    }))
    .sort((a, b) => ORDEN_SEVERIDAD[a.prioridad] - ORDEN_SEVERIDAD[b.prioridad] || a.numero - b.numero)
    .map(({ numero: _numero, ...fila }) => fila)
}
