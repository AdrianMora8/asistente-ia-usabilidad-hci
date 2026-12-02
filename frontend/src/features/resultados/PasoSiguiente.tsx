import { Boton } from '../../components/ui'
import type { EstadoMatrices } from '../matrices/estado'
import type { Pestana } from './Resultados'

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
      return { texto: 'Mira qué tan grave es lo encontrado y empieza por lo más urgente.', boton: { etiqueta: 'Ver los problemas', destino: 'problemas' } }
    case 'problemas':
      return { texto: 'Revisa cada problema y su mejora. Cuando termines, pide el rediseño a la IA.', boton: { etiqueta: 'Siguiente: Propuesta de interfaz', destino: 'propuesta' } }
    case 'accesibilidad':
      return { texto: 'Los criterios en «No cumple» son los que hay que corregir primero.', boton: { etiqueta: 'Siguiente: Propuesta de interfaz', destino: 'propuesta' } }
    case 'propuesta':
      return propuestas === 0
        ? { texto: 'Elige la pantalla, adjunta una captura para que la IA se parezca a la real y pulsa «Generar propuesta con IA».' }
        : { texto: 'Compara el prototipo con la pantalla actual. Si te gusta, convierte los problemas en historias de usuario.', boton: { etiqueta: 'Siguiente: Backlog', destino: 'backlog' } }
    case 'backlog':
      if (historias.length === 0) return { texto: 'Pulsa «Generar historias de usuario»: la IA redacta una por problema.' }
      return pendientes > 0
        ? { texto: `Acepta o descarta cada historia (faltan ${pendientes}). Las descartadas no se exportan.` }
        : { texto: 'Historias revisadas. Ya puedes descargar el informe y el backlog.', boton: { etiqueta: 'Siguiente: Exportar', destino: 'exportar' } }
    case 'trazabilidad':
      return { texto: 'Aquí se ve qué problema originó cada historia y cada mejora.', boton: { etiqueta: 'Siguiente: Exportar', destino: 'exportar' } }
    case 'exportar':
      return { texto: 'Descarga el informe (.md o PDF) y el backlog. Con eso terminaste el recorrido.' }
  }
}

export function PasoSiguiente({ estado, pestana, onPestana }: Props) {
  const guia = guiaDelPaso(estado, pestana)
  return (
    <aside className="siguiente" aria-label="Siguiente paso">
      <p className="siguiente__texto">
        <strong>Qué hacer ahora:</strong> {guia.texto}
      </p>
      {guia.boton ? (
        <Boton variante="primario" onClick={() => onPestana(guia.boton!.destino)}>
          {guia.boton.etiqueta}
        </Boton>
      ) : null}
    </aside>
  )
}
