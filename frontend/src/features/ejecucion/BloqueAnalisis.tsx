import type { ReactNode } from 'react'
import { ChipNivel } from '../../components/ui'
import type { AnalisisEditable, Origen } from '../../types/contrato'

interface Props {
  variante: 'ia' | 'humano'
  etiqueta: string
  origen?: Origen
  contenido: AnalisisEditable
  acciones: ReactNode
}

export function BloqueAnalisis({ variante, etiqueta, origen, contenido, acciones }: Props) {
  return (
    <section className={`bloque bloque--${variante}`} aria-label={etiqueta}>
      <header className="bloque__cabecera">
        <span className="bloque__etiqueta">{etiqueta}</span>
        {origen ? (
          <span className="chip chip--neutro">{origen === 'gemini' ? 'Gemini' : 'Simulado'}</span>
        ) : null}
      </header>
      <p className="bloque__historia">{contenido.historiaUsuario}</p>
      <h4 className="bloque__subtitulo">Criterios de aceptación</h4>
      <ul className="bloque__criterios">
        {contenido.criteriosAceptacion.map((c, i) => (
          <li key={`${i}-${c}`}>{c}</li>
        ))}
      </ul>
      <h4 className="bloque__subtitulo">Tareas técnicas</h4>
      <ul className="bloque__criterios">
        {(contenido.tareasTecnicas ?? []).map((t, i) => (
          <li key={`${i}-${t}`}>{t}</li>
        ))}
      </ul>
      <div className="bloque__chips">
        <ChipNivel nivel={contenido.severidad} prefijo="Severidad" />
        <ChipNivel nivel={contenido.prioridad} prefijo="Prioridad" />
      </div>
      <h4 className="bloque__subtitulo">Recomendación</h4>
      <p>{contenido.recomendacion}</p>
      <div className="bloque__acciones">{acciones}</div>
    </section>
  )
}
