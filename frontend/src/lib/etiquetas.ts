import type { Nivel, Resultado, TipoDecision } from '../types/contrato'

export const ETIQUETA_RESULTADO: Record<Resultado, string> = {
  si: 'Sí',
  con_ayuda: 'Con ayuda',
  no: 'No',
}

export const ETIQUETA_NIVEL: Record<Nivel, string> = {
  alta: 'Alta',
  media: 'Media',
  baja: 'Baja',
}

export const ETIQUETA_DECISION: Record<TipoDecision, string> = {
  aceptada: 'Aceptada',
  editada: 'Editada',
  descartada: 'Descartada',
}

export const ESCALA_SATISFACCION = [1, 2, 3, 4, 5] as const

export const ICONO_RESULTADO: Record<Resultado, string> = {
  si: '✓',
  con_ayuda: '!',
  no: '✕',
}
