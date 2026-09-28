import type { Nivel, Resultado } from '../types/contrato'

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

export const ICONO_RESULTADO: Record<Resultado, string> = {
  si: '✓',
  con_ayuda: '!',
  no: '✕',
}
