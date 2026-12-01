import type { ButtonHTMLAttributes, ReactNode } from 'react'
import type { Nivel } from '../types/contrato'
import { ETIQUETA_NIVEL } from '../lib/etiquetas'

type Variante = 'primario' | 'secundario' | 'ia' | 'fantasma'

interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
}

export function Boton({ variante = 'secundario', className = '', ...resto }: PropsBoton) {
  return <button type="button" className={`btn btn--${variante} ${className}`.trim()} {...resto} />
}

interface PropsCampo {
  id: string
  etiqueta: string
  error?: string
  ayuda?: string
  children: ReactNode
}

export function Campo({ id, etiqueta, error, ayuda, children }: PropsCampo) {
  return (
    <div className={`campo${error ? ' campo--error' : ''}`}>
      <label htmlFor={id} className="campo__etiqueta">
        {etiqueta}
      </label>
      {children}
      {ayuda && !error ? <p className="campo__ayuda">{ayuda}</p> : null}
      {error ? (
        <p className="campo__error" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function ChipNivel({ nivel, prefijo }: { nivel: Nivel; prefijo?: string }) {
  return (
    <span className={`chip chip--${nivel}`}>
      {prefijo ? `${prefijo}: ` : ''}
      {ETIQUETA_NIVEL[nivel]}
    </span>
  )
}

export function Spinner() {
  return <span className="spinner" aria-hidden="true" />
}
