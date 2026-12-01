import type { Nivel, Observacion, Tarea } from '../../types/contrato'
import { ETIQUETA_RESULTADO } from '../../lib/etiquetas'
import type { NivelSeveridad } from './datos'

/** Un problema de una observación listo para revisarse y guardarse en la matriz heurística. */
export interface BorradorHallazgo {
  /** Observación de la que sale, por ejemplo «P2 · T2». */
  origen: string
  heuristica: number
  /** true si la heurística se propuso por palabras clave: la persona debe confirmarla. */
  heuristicaSugerida: boolean
  pantalla: string
  problema: string
  severidad: NivelSeveridad
  evidencia: string
  mejora: string
}

export const CLAVE_BORRADOR = 'usabilidad.borrador-hallazgo.v1'

const quitarAcentos = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** Palabras clave por heurística, en el orden en que se prueban (de lo más específico a lo más general). */
const REGLAS: { heuristica: number; claves: string[] }[] = [
  { heuristica: 9, claves: ['mensaje de error', 'mensajes de error', 'no explica el error', 'error confuso', 'no dice que paso'] },
  { heuristica: 2, claves: ['icono', 'simbolo', 'no se entiende', 'no entiendo', 'no entendi', 'significa', 'confuso', 'lenguaje', 'termino', 'nombre del menu'] },
  { heuristica: 1, claves: ['cargando', 'carga lenta', 'tarda', 'espera', 'no avisa', 'sin respuesta', 'progreso', 'no sabia si'] },
  { heuristica: 3, claves: ['deshacer', 'cancelar', 'no pude volver', 'no pude salir', 'sin confirmacion'] },
  { heuristica: 4, claves: ['no coincide', 'inconsistente', 'distinto', 'diferente', 'repetido', 'se llama'] },
  { heuristica: 5, claves: ['me equivoque', 'equivoc', 'sin validar', 'obligatorio', 'por error'] },
  { heuristica: 8, claves: ['lista grande', 'lista enorme', 'saturad', 'demasiad', 'mucha informacion', 'ruido', 'desordenad', 'tabla ancha', 'rompe el diseno', 'daña el diseno'] },
  { heuristica: 6, claves: ['no encontr', 'no vio', 'no veo', 'no lo vi', 'escondid', 'oculto', 'no esta visible', 'donde esta', 'no aparece'] },
  { heuristica: 7, claves: ['atajo', 'muchos pasos', 'repetitiv', 'tedios', 'demasiados clics'] },
  { heuristica: 10, claves: ['ayuda', 'manual', 'instrucciones', 'guia', 'no explica'] },
]

/** Propone una heurística a partir del texto; devuelve null si ninguna palabra clave coincide. */
export function sugerirHeuristica(texto: string): number | null {
  const t = quitarAcentos(texto)
  for (const regla of REGLAS) {
    if (regla.claves.some((c) => t.includes(quitarAcentos(c)))) return regla.heuristica
  }
  return null
}

const SEVERIDAD_DE_NIVEL: Record<Nivel, NivelSeveridad> = { alta: 3, media: 2, baja: 1 }

function recortar(texto: string, maximo: number): string {
  const limpio = texto.replace(/\s+/g, ' ').trim()
  return limpio.length <= maximo ? limpio : limpio.slice(0, maximo - 1).trimEnd() + '…'
}

/** Arma el borrador de hallazgo con los datos de una observación y, si existe, el análisis revisado de la IA. */
export function construirBorrador(o: Observacion, tarea?: Tarea): BorradorHallazgo {
  const problema = (o.problemaDetectado?.trim() || o.comentario.trim()).trim()
  const analisis = o.analisisEditado ?? o.analisis
  const nivel = analisis?.severidad
  const severidad: NivelSeveridad = nivel
    ? SEVERIDAD_DE_NIVEL[nivel]
    : o.resultado === 'no'
      ? 3
      : o.resultado === 'con_ayuda'
        ? 2
        : 1
  const origen = `${o.participanteId} · ${o.tareaId}`
  const partes = [
    `Observación ${origen}: ${ETIQUETA_RESULTADO[o.resultado].toLowerCase()}`,
    `${o.numeroErrores} ${o.numeroErrores === 1 ? 'error' : 'errores'}`,
    ...(o.satisfaccion !== undefined ? [`satisfacción ${o.satisfaccion}/5`] : []),
  ]
  const sugerida = sugerirHeuristica(`${o.problemaDetectado ?? ''} ${o.comentario}`)
  return {
    origen,
    heuristica: sugerida ?? 1,
    heuristicaSugerida: sugerida !== null,
    pantalla: recortar(tarea ? `${tarea.id}: ${tarea.descripcion}` : o.tareaId, 100),
    problema: recortar(problema, 400),
    severidad,
    evidencia: recortar(`${partes.join(', ')}. Comentario del participante: «${o.comentario.trim()}»`, 200),
    mejora: recortar(analisis?.recomendacion ?? '', 400),
  }
}

export function guardarBorrador(b: BorradorHallazgo): void {
  try {
    localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(b))
  } catch {
    /* sin almacenamiento: no se puede pasar el borrador */
  }
}

export function leerBorrador(): BorradorHallazgo | null {
  try {
    const crudo = localStorage.getItem(CLAVE_BORRADOR)
    if (!crudo) return null
    const b = JSON.parse(crudo) as Partial<BorradorHallazgo>
    return typeof b.problema === 'string' && typeof b.heuristica === 'number' ? (b as BorradorHallazgo) : null
  } catch {
    return null
  }
}

export function descartarBorrador(): void {
  try {
    localStorage.removeItem(CLAVE_BORRADOR)
  } catch {
    /* nada que limpiar */
  }
}

/** Identificador estable del hallazgo que nace de una observación: evita importarla dos veces. */
export const idHallazgoDe = (observacionId: string) => `obs-${observacionId}`

/** Una observación aporta un problema si lo dice el participante, no completó la tarea sola o quedó poco satisfecho. */
export function tieneProblema(o: Observacion): boolean {
  return Boolean(o.problemaDetectado?.trim()) || o.resultado !== 'si' || (o.satisfaccion !== undefined && o.satisfaccion <= 2)
}

export interface Importables {
  /** Con heurística sugerida: se pueden traer de una vez. */
  listas: { observacionId: string; borrador: BorradorHallazgo }[]
  /** Sin heurística clara: se pasan una por una con el botón de la observación. */
  sinHeuristica: number
}

/** Observaciones con problema que todavía no están en la matriz heurística. */
export function importables(observaciones: Observacion[], tareas: Tarea[], idsExistentes: string[]): Importables {
  const listas: Importables['listas'] = []
  let sinHeuristica = 0
  for (const o of observaciones) {
    if (!tieneProblema(o) || idsExistentes.includes(idHallazgoDe(o.id))) continue
    const borrador = construirBorrador(
      o,
      tareas.find((t) => t.id === o.tareaId),
    )
    if (borrador.heuristicaSugerida) listas.push({ observacionId: o.id, borrador })
    else sinHeuristica += 1
  }
  return { listas, sinHeuristica }
}
