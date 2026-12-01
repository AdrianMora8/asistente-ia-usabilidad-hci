import { Boton } from './ui'
import { Icono } from './Iconos'
import type { NombreIcono } from './Iconos'

const PASOS: { icono: NombreIcono; titulo: string; texto: string }[] = [
  {
    icono: 'configurar',
    titulo: 'Configura el plan',
    texto: 'Define el proyecto, los participantes (con códigos como P1, P2) y las tareas de la prueba.',
  },
  {
    icono: 'registrar',
    titulo: 'Registra lo observado',
    texto: 'Anota resultado, tiempo, errores, satisfacción y un comentario por cada tarea.',
  },
  {
    icono: 'destellos',
    titulo: 'Analiza con IA y decide',
    texto: 'La IA propone historia, criterios y tareas técnicas. Tú aceptas, editas o descartas.',
  },
  {
    icono: 'exportar',
    titulo: 'Revisa y exporta',
    texto: 'Mira el dashboard y lleva los hallazgos revisados a Markdown o PDF.',
  },
]

interface Props {
  onEmpezar: () => void
  onEjemplo: () => void
  onOcultar: () => void
}

export function Bienvenida({ onEmpezar, onEjemplo, onOcultar }: Props) {
  return (
    <section className="bienvenida" aria-labelledby="titulo-bienvenida">
      <div className="bienvenida__texto">
        <p className="bienvenida__etiqueta">Interacción Humano–Computador · Usability Test Dashboard 2.0</p>
        <h2 id="titulo-bienvenida">De la observación a la historia de usuario, con tu criterio al mando</h2>
        <p>
          Registra una prueba de usabilidad y deja que la IA te proponga un borrador. Siempre ves qué escribió la IA y qué
          revisaste tú.
        </p>
        <div className="bienvenida__acciones">
          <Boton variante="primario" onClick={onEmpezar}>
            Empezar a configurar
            <Icono nombre="flecha" tamano={18} />
          </Boton>
          <Boton onClick={onEjemplo}>Ver con datos de ejemplo</Boton>
          <button type="button" className="enlace" onClick={onOcultar}>
            Ocultar esta guía
          </button>
        </div>
      </div>
      <ol className="bienvenida__pasos">
        {PASOS.map((p, i) => (
          <li key={p.titulo} className="paso-guia">
            <span className="paso-guia__icono">
              <Icono nombre={p.icono} tamano={22} />
            </span>
            <div>
              <h3>
                <span className="paso-guia__numero">{i + 1}.</span> {p.titulo}
              </h3>
              <p>{p.texto}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
