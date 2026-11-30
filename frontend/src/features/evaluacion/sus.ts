import type { VersionEvaluada } from '../../types/contrato'

export type { VersionEvaluada }

export const ETIQUETA_VERSION: Record<VersionEvaluada, string> = {
  inicial: 'Versión inicial',
  final: 'Versión final',
}

/** Los 10 ítems del System Usability Scale (SUS) en español. Los impares son positivos y los pares negativos. */
export const ITEMS_SUS: string[] = [
  'Creo que me gustaría utilizar este sistema con frecuencia.',
  'Encontré el sistema innecesariamente complejo.',
  'Pensé que el sistema era fácil de usar.',
  'Creo que necesitaría el apoyo de un experto para poder utilizar este sistema.',
  'Encontré que las diversas funciones del sistema estaban bien integradas.',
  'Pensé que había demasiada inconsistencia en este sistema.',
  'Imagino que la mayoría de las personas aprenderían a utilizar este sistema muy rápidamente.',
  'Encontré el sistema muy incómodo de utilizar.',
  'Me sentí muy seguro al utilizar el sistema.',
  'Necesité aprender muchas cosas antes de poder utilizar el sistema.',
]

export const ESCALA_SUS = [1, 2, 3, 4, 5] as const

export const EXTREMOS_SUS = { 1: 'Totalmente en desacuerdo', 5: 'Totalmente de acuerdo' }

export interface RespuestaSus {
  id: string
  participante: string
  version: VersionEvaluada
  /** Diez valores de 1 a 5, uno por ítem y en el mismo orden que ITEMS_SUS. */
  respuestas: number[]
  creadaEn: string
}

export function respuestasValidas(respuestas: number[]): boolean {
  return (
    respuestas.length === ITEMS_SUS.length && respuestas.every((r) => Number.isInteger(r) && r >= 1 && r <= 5)
  )
}

/** Puntaje SUS de 0 a 100: ítems impares aportan (valor - 1), pares (5 - valor), y la suma se multiplica por 2.5. */
export function puntajeSus(respuestas: number[]): number {
  if (!respuestasValidas(respuestas)) throw new Error('El SUS necesita 10 respuestas de 1 a 5.')
  const suma = respuestas.reduce((total, valor, indice) => total + (indice % 2 === 0 ? valor - 1 : 5 - valor), 0)
  return suma * 2.5
}

export function interpretarSus(puntaje: number): string {
  if (puntaje >= 80.3) return 'Excelente'
  if (puntaje >= 68) return 'Buena (sobre el promedio de 68)'
  if (puntaje >= 51) return 'Regular (bajo el promedio de 68)'
  return 'Deficiente'
}

export interface ResumenVersion {
  version: VersionEvaluada
  participantes: number
  promedio: number | null
}

export function resumenPorVersion(respuestas: RespuestaSus[]): ResumenVersion[] {
  return (['inicial', 'final'] as VersionEvaluada[]).map((version) => {
    const de = respuestas.filter((r) => r.version === version)
    return {
      version,
      participantes: de.length,
      promedio:
        de.length === 0
          ? null
          : Math.round((de.reduce((suma, r) => suma + puntajeSus(r.respuestas), 0) / de.length) * 10) / 10,
    }
  })
}

export const CLAVE_SUS = 'usabilidad.sus.v1'

export function cargarSus(): RespuestaSus[] {
  try {
    const crudo = localStorage.getItem(CLAVE_SUS)
    if (!crudo) return []
    const valor: unknown = JSON.parse(crudo)
    if (!Array.isArray(valor)) return []
    return valor.filter(
      (r): r is RespuestaSus =>
        typeof r === 'object' &&
        r !== null &&
        typeof r.id === 'string' &&
        typeof r.participante === 'string' &&
        (r.version === 'inicial' || r.version === 'final') &&
        Array.isArray(r.respuestas) &&
        respuestasValidas(r.respuestas),
    )
  } catch {
    return []
  }
}

export function guardarSus(respuestas: RespuestaSus[]): void {
  try {
    localStorage.setItem(CLAVE_SUS, JSON.stringify(respuestas))
  } catch {
    /* sin acceso al almacenamiento: los datos siguen en memoria */
  }
}
