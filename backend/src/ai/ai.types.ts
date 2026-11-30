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
