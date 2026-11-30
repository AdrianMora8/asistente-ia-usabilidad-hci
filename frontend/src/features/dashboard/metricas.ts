import type { Resultado, Sesion, Tarea, TipoDecision } from '../../types/contrato'

export interface Filtro {
  participanteId: string
  tareaId: string
}

export const SIN_FILTRO: Filtro = { participanteId: '', tareaId: '' }

export interface FilaTarea {
  tarea: Tarea
  observaciones: number
  tasaExito: number
  tiempoPromedio: number
  errores: number
  satisfaccionPromedio: number | null
}

export interface ProblemaFrecuente {
  texto: string
  veces: number
}

export function filtrarSesion(sesion: Sesion, filtro: Filtro): Sesion {
  return {
    ...sesion,
    observaciones: sesion.observaciones.filter(
      (o) =>
        (!filtro.participanteId || o.participanteId === filtro.participanteId) &&
        (!filtro.tareaId || o.tareaId === filtro.tareaId),
    ),
  }
}

export function distribucionResultados(sesion: Sesion): Record<Resultado, number> {
  const conteo: Record<Resultado, number> = { si: 0, con_ayuda: 0, no: 0 }
  for (const o of sesion.observaciones) conteo[o.resultado] += 1
  return conteo
}

function promedio(valores: number[], decimales: number): number | null {
  if (valores.length === 0) return null
  const factor = 10 ** decimales
  return Math.round((valores.reduce((a, b) => a + b, 0) / valores.length) * factor) / factor
}

export function metricasPorTarea(sesion: Sesion): FilaTarea[] {
  return sesion.tareas
    .map((tarea) => {
      const obs = sesion.observaciones.filter((o) => o.tareaId === tarea.id)
      const exitosas = obs.filter((o) => o.resultado === 'si').length
      return {
        tarea,
        observaciones: obs.length,
        tasaExito: obs.length === 0 ? 0 : Math.round((exitosas / obs.length) * 100),
        tiempoPromedio: promedio(
          obs.map((o) => o.tiempoSegundos),
          0,
        ) ?? 0,
        errores: obs.reduce((suma, o) => suma + o.numeroErrores, 0),
        satisfaccionPromedio: promedio(
          obs.flatMap((o) => (o.satisfaccion === undefined ? [] : [o.satisfaccion])),
          1,
        ),
      }
    })
    .filter((fila) => fila.observaciones > 0)
}

export function problemasFrecuentes(sesion: Sesion, limite = 5): ProblemaFrecuente[] {
  const grupos = new Map<string, ProblemaFrecuente>()
  sesion.observaciones.forEach((o) => {
    const texto = o.problemaDetectado?.trim()
    if (!texto) return
    const clave = texto.toLowerCase()
    const actual = grupos.get(clave)
    if (actual) actual.veces += 1
    else grupos.set(clave, { texto, veces: 1 })
  })
  return [...grupos.values()].sort((a, b) => b.veces - a.veces).slice(0, limite)
}

/** Cuenta las decisiones registradas sobre las sugerencias de la IA. */
export function resumenDecisiones(sesion: Sesion): Record<TipoDecision, number> {
  const conteo: Record<TipoDecision, number> = { aceptada: 0, editada: 0, descartada: 0 }
  for (const o of sesion.observaciones) {
    for (const d of o.decisiones ?? []) conteo[d.tipo] += 1
  }
  return conteo
}
