import { useContext } from 'react'
import { Contexto } from './contexto'
import type { ValorSesion } from './contexto'

export function useSesion(): ValorSesion {
  const valor = useContext(Contexto)
  if (!valor) throw new Error('useSesion debe usarse dentro de SesionProvider')
  return valor
}
