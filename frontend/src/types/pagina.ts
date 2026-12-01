/** Contrato con el endpoint `/pagina` del backend (análisis de una página). */

export type TipoPagina = 'login' | 'formulario' | 'generica'
export type EstadoCriterioAuto = 'cumple' | 'no_cumple' | 'sin_verificar'

export interface HallazgoAuto {
  clave: string
  /** Número de la heurística de Nielsen (1 a 10). */
  heuristica: number
  /** De 1 (cosmético) a 3 (mayor). */
  severidad: number
  titulo: string
  descripcion: string
  evidencia: string
  esfuerzo: 'Bajo' | 'Medio' | 'Alto'
  mejora: string
}

export interface CriterioAuto {
  /** Código WCAG 2.2, por ejemplo «1.4.3». */
  codigo: string
  nombre: string
  nivel: 'A' | 'AA'
  estado: EstadoCriterioAuto
  nota: string
  mejora?: string
}

export interface InstantaneaPantalla {
  url: string | null
  tipoPagina: TipoPagina
  titulo: string
  encabezados: string[]
  campos: { tipo: string; nombre: string; etiqueta: string }[]
  botones: string[]
  enlaces: string[]
  menu: string[]
  tablas: { columnas: string[] }[]
}

export interface TareaSugerida {
  descripcion: string
  criterioExito: string
}

export interface ResultadoAnalisis {
  url: string | null
  tipoPagina: TipoPagina
  instantanea: InstantaneaPantalla
  hallazgos: HallazgoAuto[]
  criterios: CriterioAuto[]
  gestalt: { principio: string; estado: 'sin_verificar'; nota: string }[]
  tareasSugeridas: TareaSugerida[]
  advertencias: string[]
  /** true si se midieron contraste y tamaño de controles con el navegador. */
  medido: boolean
  estadisticas: {
    campos: number
    imagenes: number
    enlaces: number
    botones: number
    encabezados: number
    formularios: number
  }
}

export interface PeticionAnalisis {
  url?: string
  html?: string
  renderizar?: boolean
  permitirLocal?: boolean
}

export interface EstadoNavegador {
  abierta: boolean
  url?: string
  titulo?: string
}
