import { createContext } from 'react'
import type { Dispatch } from 'react'
import type { Accion, Estado } from './sesion'

export interface ValorSesion {
  estado: Estado
  dispatch: Dispatch<Accion>
}

export const Contexto = createContext<ValorSesion | null>(null)
