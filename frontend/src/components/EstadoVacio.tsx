import type { ReactNode } from 'react'
import { Icono } from './Iconos'
import type { NombreIcono } from './Iconos'

interface Props {
  icono?: NombreIcono
  titulo: string
  children?: ReactNode
}

/** Estado vacío que orienta: dice qué falta y qué hacer, en vez de dejar un hueco. */
export function EstadoVacio({ icono = 'vacio', titulo, children }: Props) {
  return (
    <div className="estado-vacio">
      <span className="estado-vacio__icono">
        <Icono nombre={icono} tamano={26} />
      </span>
      <p className="estado-vacio__titulo">{titulo}</p>
      {children ? <p className="estado-vacio__texto">{children}</p> : null}
    </div>
  )
}
