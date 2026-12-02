import { Boton } from '../../components/ui'
import type { EstadoMatrices } from '../matrices/estado'
import type { Pestana } from './Resultados'

/** El recorrido completo, en el orden de las pestañas: nadie se salta un paso sin querer. */
export const ORDEN: Pestana[] = ['resumen', 'problemas', 'accesibilidad', 'propuesta', 'backlog', 'trazabilidad', 'exportar']

interface Props {
  estado: EstadoMatrices
  pestana: Pestana
  onPestana: (pestana: Pestana) => void
}

interface Guia {
  texto: string
  boton?: { etiqueta: string; destino: Pestana }
}

/** Dice en una frase qué hacer ahora y lleva a la siguiente pestaña con un botón. */
export function guiaDelPaso(estado: EstadoMatrices, pestana: Pestana): Guia {
  const propuestas = Object.keys(estado.propuestas ?? {}).length
  const historias = estado.backlog ?? []
  const pendientes = historias.filter((h) => h.decision === 'pendiente').length
  switch (pestana) {
    case 'resumen':
      return { texto: 'Mira qué tan grave es lo encontrado y empieza por lo más urgente.', boton: { etiqueta: 'Siguiente: Problemas', destino: 'problemas' } }
    case 'problemas':
      return { texto: 'Revisa cada problema y su mejora. Después revisa la accesibilidad.', boton: { etiqueta: 'Siguiente: Accesibilidad', destino: 'accesibilidad' } }
    case 'accesibilidad':
      return { texto: 'Los criterios en «No cumple» son los que hay que corregir primero. Con todo revisado, pide el rediseño a la IA.', boton: { etiqueta: 'Siguiente: Propuesta de interfaz', destino: 'propuesta' } }
    case 'propuesta':
      return propuestas === 0
        ? {
            texto: 'Elige la pantalla, adjunta una captura para que la IA se parezca a la real y pulsa «Generar propuesta con IA».',
            boton: { etiqueta: 'Omitir la propuesta e ir al Backlog', destino: 'backlog' },
          }
        : { texto: 'Compara el prototipo con la pantalla actual. Si te gusta, convierte los problemas en historias de usuario (siguiente: Backlog). Puedes generar otra pantalla eligiéndola arriba.', boton: { etiqueta: 'Siguiente: Backlog', destino: 'backlog' } }
    case 'backlog':
      if (historias.length === 0) {
        return {
          texto: 'Pulsa «Generar historias de usuario»: la IA redacta una por problema.',
          boton: { etiqueta: 'Omitir el backlog e ir a Trazabilidad', destino: 'trazabilidad' },
        }
      }
      return pendientes > 0
        ? {
            texto: `Acepta o descarta cada historia (faltan ${pendientes}). Las descartadas no se exportan.`,
            boton: { etiqueta: 'Siguiente: Trazabilidad', destino: 'trazabilidad' },
          }
        : { texto: 'Historias revisadas. Mira la trazabilidad (qué problema originó cada historia) y luego exporta.', boton: { etiqueta: 'Siguiente: Trazabilidad', destino: 'trazabilidad' } }
    case 'trazabilidad':
      return { texto: 'Aquí se ve qué problema originó cada historia y cada mejora. Solo hay que mirarla.', boton: { etiqueta: 'Siguiente: Exportar', destino: 'exportar' } }
    case 'exportar':
      return { texto: 'Descarga el informe (.md o PDF) y el backlog. Con eso terminaste el recorrido.' }
  }
}

export function PasoSiguiente({ estado, pestana, onPestana }: Props) {
  const guia = guiaDelPaso(estado, pestana)
  const indice = ORDEN.indexOf(pestana)
  const anterior = indice > 0 ? ORDEN[indice - 1] : null
  return (
    <aside className="siguiente" aria-label="Siguiente paso">
      <p className="siguiente__texto">
        <span className="siguiente__paso">
          Paso {indice + 1} de {ORDEN.length}
        </span>
        <strong>Qué hacer ahora:</strong> {guia.texto}
      </p>
      <div className="siguiente__botones">
        {anterior ? (
          <Boton onClick={() => onPestana(anterior)}>Anterior</Boton>
        ) : null}
        {guia.boton ? (
          <Boton variante="primario" onClick={() => onPestana(guia.boton!.destino)}>
            {guia.boton.etiqueta}
          </Boton>
        ) : null}
      </div>
    </aside>
  )
}
