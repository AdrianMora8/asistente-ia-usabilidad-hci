import { useEffect, useRef } from 'react'
import { Boton } from './ui'

const PASOS: { titulo: string; texto: string }[] = [
  {
    titulo: 'Pega la dirección',
    texto: 'Escribe la URL completa (https://…). Si la página carga su contenido con JavaScript, abre «Más opciones» y marca «Renderizar con navegador».',
  },
  { titulo: 'Analiza', texto: 'Pulsa «Analizar página». En unos segundos aparecen los resultados.' },
  {
    titulo: 'Revisa y propón',
    texto: 'Empieza por el Resumen y los Problemas. En «Propuesta de interfaz» elige la pantalla, adjunta una captura y genera el prototipo.',
  },
  {
    titulo: 'Convierte en tareas y exporta',
    texto: 'En «Backlog» genera las historias, acepta o descarta cada una y en «Exportar» descarga el informe y el backlog.',
  },
]

const CONSEJOS: string[] = [
  'Una pantalla a la vez: la propuesta rediseña solo la pantalla que elijas.',
  'Adjunta 1 a 3 capturas de cómo es hoy la pantalla: así el prototipo se parece a la real.',
  'Describe la pantalla en palabras (menú, tabla, botones) si no tienes captura.',
  'Revisa el prototipo antes de mostrarlo: la IA puede repetir textos visibles de la captura.',
]

const PROBLEMAS: { falla: string; solucion: string }[] = [
  { falla: 'Sale casi vacío o con problemas raros.', solucion: 'La página carga con JavaScript: marca «Renderizar con navegador» y vuelve a analizar.' },
  { falla: 'Error 501 al renderizar.', solucion: 'Falta instalar una dependencia: ejecuta «npm install» en la carpeta backend y reinicia el backend.' },
  { falla: 'No responde o dice que no se pudo analizar.', solucion: 'Comprueba que el backend esté encendido (http://localhost:3000/health debe decir ok).' },
  { falla: 'La respuesta dice «Simulado».', solucion: 'La IA no está activa: falta la clave de Gemini en backend/.env y reiniciar el backend.' },
  { falla: 'La página pide iniciar sesión.', solucion: 'Abre «Más formas de analizar» → «Con inicio de sesión»: inicias sesión tú en la ventana y la app captura las pantallas. Nunca escribas contraseñas en la aplicación.' },
]

const GLOSARIO: { termino: string; definicion: string }[] = [
  { termino: 'Heurística de Nielsen', definicion: 'Una de las 10 reglas de usabilidad (por ejemplo, «visibilidad del estado» o «prevención de errores»).' },
  { termino: 'WCAG 2.2', definicion: 'Pautas de accesibilidad web. Cada criterio puede cumplirse, cumplirse en parte o no cumplirse.' },
  { termino: 'Gravedad', definicion: '1 cosmético, 2 menor, 3 mayor, 4 catastrófico: qué tanto afecta a quien usa la página.' },
  { termino: 'Backlog', definicion: 'Lista de historias de usuario («Como…, quiero…, para…») que el equipo desarrollará para corregir los problemas.' },
]

/** Boletín de ayuda: qué hacer en cada paso, consejos y qué hacer si algo falla. */
export function AyudaUrl({ onCerrar }: { onCerrar: () => void }) {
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
      const enfocables = [...caja.querySelectorAll<HTMLElement>('button:not(:disabled), a[href]')]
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
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-ayuda-url">
      <div className="modal__caja ayuda" ref={cajaRef}>
        <header className="export__cabecera">
          <h2 id="titulo-ayuda-url">Guía paso a paso</h2>
          <Boton onClick={onCerrar}>Cerrar</Boton>
        </header>

        <p className="texto-suave">
          Esta herramienta revisa una página web con las reglas de usabilidad de Nielsen y las pautas de accesibilidad WCAG 2.2, propone cómo
          rediseñarla y escribe el backlog para corregirla.
        </p>

        <section aria-labelledby="ayuda-pasos">
          <h3 id="ayuda-pasos">Cómo usarla en 4 pasos</h3>
          <ol className="ayuda__pasos">
            {PASOS.map((p, i) => (
              <li key={p.titulo}>
                <span className="ayuda__numero">{i + 1}</span>
                <div>
                  <strong>{p.titulo}.</strong> {p.texto}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="ayuda-consejos">
          <h3 id="ayuda-consejos">Para que el prototipo salga mejor</h3>
          <ul>
            {CONSEJOS.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="ayuda-fallas">
          <h3 id="ayuda-fallas">Si algo falla</h3>
          <dl className="glosario">
            {PROBLEMAS.map((p) => (
              <div key={p.falla}>
                <dt>{p.falla}</dt>
                <dd>{p.solucion}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="ayuda-glosario">
          <h3 id="ayuda-glosario">Palabras que verás</h3>
          <dl className="glosario">
            {GLOSARIO.map((g) => (
              <div key={g.termino}>
                <dt>{g.termino}</dt>
                <dd>{g.definicion}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="ayuda-personas">
          <h3 id="ayuda-personas">¿Quieres probar con personas?</h3>
          <p>
            Para registrar tareas, tiempos, errores y el cuestionario SUS con participantes, usa el{' '}
            <a href="/?modo=manual">modo manual</a>.
          </p>
        </section>
      </div>
    </div>
  )
}
