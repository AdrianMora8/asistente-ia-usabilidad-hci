export type TipoPagina = 'login' | 'formulario' | 'generica';
export type Esfuerzo = 'Bajo' | 'Medio' | 'Alto';
export type EstadoCriterioAuto = 'cumple' | 'no_cumple' | 'sin_verificar';

/** Un problema detectado en el HTML; cada uno cita la evidencia de la que sale. */
export interface HallazgoAuto {
  clave: string;
  /** Número de la heurística de Nielsen (1 a 10). */
  heuristica: number;
  /** Severidad de 1 (cosmético) a 3 (mayor). */
  severidad: number;
  titulo: string;
  descripcion: string;
  evidencia: string;
  esfuerzo: Esfuerzo;
  mejora: string;
}

export interface CriterioAuto {
  /** Código WCAG 2.2, por ejemplo «1.4.3». */
  codigo: string;
  nombre: string;
  nivel: 'A' | 'AA';
  estado: EstadoCriterioAuto;
  nota: string;
  /** Cómo corregirlo; solo cuando el criterio no se cumple. */
  mejora?: string;
}

export interface PrincipioGestaltAuto {
  principio: string;
  estado: 'sin_verificar';
  nota: string;
}

export interface CampoInstantanea {
  tipo: string;
  nombre: string;
  etiqueta: string;
}

/** Cómo es la pantalla hoy: sirve para que el rediseño conserve su estructura. */
export interface InstantaneaPantalla {
  url: string | null;
  tipoPagina: TipoPagina;
  titulo: string;
  encabezados: string[];
  campos: CampoInstantanea[];
  botones: string[];
  enlaces: string[];
  menu: string[];
  tablas: { columnas: string[] }[];
}

export interface EstadisticasPagina {
  campos: number;
  imagenes: number;
  enlaces: number;
  botones: number;
  encabezados: number;
  formularios: number;
}

export interface TareaSugerida {
  descripcion: string;
  criterioExito: string;
}

/** Medidas tomadas con el navegador: contraste real y tamaño de los controles. */
export interface MedidasNavegador {
  contraste: { revisados: number; bajos: { texto: string; razon: number }[] };
  objetivos: {
    revisados: number;
    pequenos: { nombre: string; ancho: number; alto: number }[];
  };
}

export interface ResultadoAnalisis {
  url: string | null;
  tipoPagina: TipoPagina;
  instantanea: InstantaneaPantalla;
  hallazgos: HallazgoAuto[];
  criterios: CriterioAuto[];
  gestalt: PrincipioGestaltAuto[];
  tareasSugeridas: TareaSugerida[];
  advertencias: string[];
  /** true si se midieron contraste y tamaño de controles con el navegador. */
  medido: boolean;
  estadisticas: EstadisticasPagina;
}

export interface PaginaDescargada {
  html: string;
  urlFinal: string;
  truncada: boolean;
}

export interface CapturaPantalla {
  url: string;
  html: string;
  medidas: MedidasNavegador;
}
