export type Resultado = 'si' | 'con_ayuda' | 'no';
export type Nivel = 'alta' | 'media' | 'baja';
export type Origen = 'gemini' | 'mock';

export interface AnalisisResultado {
  origen: Origen;
  historiaUsuario: string;
  criteriosAceptacion: string[];
  tareasTecnicas: string[];
  severidad: Nivel;
  prioridad: Nivel;
  recomendacion: string;
}

export type AnalisisParcial = Partial<Omit<AnalisisResultado, 'origen'>>;

export interface CategoriaResumen {
  nombre: string;
  cantidad: number;
}

export interface ResumenResultado {
  origen: Origen;
  resumen: string;
  categorias: CategoriaResumen[];
  prioridades: string[];
  recomendaciones: string[];
}

export type ResumenParcial = Partial<Omit<ResumenResultado, 'origen'>>;

export interface CambioPropuesto {
  problema: string;
  cambio: string;
  principio: string;
}

export interface PrototipoPropuesto {
  titulo: string;
  html: string;
}

export interface PropuestaResultado {
  origen: Origen;
  resumen: string;
  cambios: CambioPropuesto[];
  prototipo: PrototipoPropuesto;
}

export interface PropuestaParcial {
  resumen?: unknown;
  cambios?: unknown;
  prototipo?: { titulo?: unknown; html?: unknown } | null;
}

export interface HistoriaBacklog {
  codigo: string;
  historiaUsuario: string;
  criteriosAceptacion: string[];
  tareasTecnicas: string[];
  prioridad: Nivel;
}

export interface BacklogResultado {
  origen: Origen;
  historias: HistoriaBacklog[];
}

export interface BacklogParcial {
  historias?: unknown;
}
