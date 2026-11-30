import { useEffect, useRef } from 'react'
import { Boton } from './ui'

const GLOSARIO: { termino: string; definicion: string }[] = [
  { termino: 'Éxito', definicion: 'Tarea completada sin ayuda. Una tarea "con ayuda" no cuenta como exitosa.' },
  { termino: 'Efectividad', definicion: 'Porcentaje de tareas con éxito.' },
  { termino: 'Eficiencia', definicion: 'Tiempo y errores que costó completar las tareas.' },
  { termino: 'Satisfacción', definicion: 'Valoración de 1 (muy baja) a 5 (muy alta) que da el participante.' },
  {
    termino: 'SUS',
    definicion: 'Cuestionario de 10 preguntas que da un puntaje de 0 a 100. El promedio de referencia es 68.',
  },
  { termino: 'Severidad y prioridad', definicion: 'Qué tan grave es el problema y qué tan pronto conviene atenderlo.' },
  { termino: 'BV (Business Value)', definicion: 'Valor de negocio de una historia, de 1 a 10.' },
  { termino: 'SP (Story Points)', definicion: 'Esfuerzo estimado de una historia.' },
  { termino: 'Cociente de decisión', definicion: 'BV dividido entre SP: a mayor cociente, más conviene hacerla primero.' },
  {
    termino: 'Datos de demostración',
    definicion: 'Los que carga el botón "Cargar ejemplo". No son resultados reales y las exportaciones lo indican.',
  },
]

/** Diálogo de ayuda: guía rápida, límites de la IA, glosario y dónde se guardan los datos. */
export function Ayuda({ onCerrar }: { onCerrar: () => void }) {
  const cajaRef = useRef<HTMLDivElement>(null)
  const cerrarRef = useRef(onCerrar)
  useEffect(() => {
    cerrarRef.current = onCerrar
  })

  useEffect(() => {
    const anterior = document.activeElement as HTMLElement | null
    const caja = cajaRef.current
    caja?.querySelector<HTMLElement>('button')?.focus()

    function alTeclear(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        cerrarRef.current()
        return
      }
      if (evento.key !== 'Tab' || !caja) return
      const enfocables = [...caja.querySelectorAll<HTMLElement>('button:not(:disabled)')]
      if (enfocables.length === 0) return
      const primero = enfocables[0]
      const ultimo = enfocables[enfocables.length - 1]
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault()
        ultimo.focus()
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault()
        primero.focus()
      }
    }
    window.addEventListener('keydown', alTeclear)
    return () => {
      window.removeEventListener('keydown', alTeclear)
      anterior?.focus()
    }
  }, [])

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-ayuda">
      <div className="modal__caja ayuda" ref={cajaRef}>
        <header className="export__cabecera">
          <h2 id="titulo-ayuda">Ayuda</h2>
          <Boton onClick={onCerrar}>Cerrar</Boton>
        </header>

        <section aria-labelledby="ayuda-uso">
          <h3 id="ayuda-uso">Cómo se usa</h3>
          <ol>
            <li>En Configuración, define el proyecto, los participantes y las tareas.</li>
            <li>En Ejecución, registra una observación por cada tarea de cada participante.</li>
            <li>Pulsa "Analizar con IA" y decide si aceptas, editas o descartas la sugerencia.</li>
            <li>Mira el Dashboard y exporta los hallazgos revisados a Markdown o PDF.</li>
          </ol>
        </section>

        <section aria-labelledby="ayuda-ia">
          <h3 id="ayuda-ia">Qué hace la IA y qué no</h3>
          <p>
            La IA propone un borrador: historia de usuario, criterios de aceptación, tareas técnicas, severidad y
            prioridad. No decide por ti. Lo que ella escribe se ve en violeta con borde punteado; lo que tú aceptas o
            editas, en verde. Si falla o no hay conexión, el sistema responde con un análisis simulado y lo rotula
            "Simulado".
          </p>
        </section>

        <section aria-labelledby="ayuda-glosario">
          <h3 id="ayuda-glosario">Glosario</h3>
          <dl className="glosario">
            {GLOSARIO.map((g) => (
              <div key={g.termino}>
                <dt>{g.termino}</dt>
                <dd>{g.definicion}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="ayuda-datos">
          <h3 id="ayuda-datos">Tus datos</h3>
          <p>
            Todo se guarda en este navegador; no hay base de datos ni cuentas. Si borras los datos del sitio o cambias de
            navegador se pierden, así que exporta los resultados importantes. "Reiniciar sesión" borra la sesión del
            asistente.
          </p>
        </section>
      </div>
    </div>
  )
}
