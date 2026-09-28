import { useEffect, useReducer } from 'react'
import type { ReactNode } from 'react'
import { guardarEstado, reducer } from './sesion'
import type { Estado } from './sesion'
import { Contexto } from './contexto'

interface Props {
  inicial: Estado
  persistir?: boolean
  children: ReactNode
}

export function SesionProvider({ inicial, persistir = true, children }: Props) {
  const [estado, dispatch] = useReducer(reducer, inicial)

  useEffect(() => {
    if (persistir) guardarEstado(estado)
  }, [estado, persistir])

  return <Contexto.Provider value={{ estado, dispatch }}>{children}</Contexto.Provider>
}
