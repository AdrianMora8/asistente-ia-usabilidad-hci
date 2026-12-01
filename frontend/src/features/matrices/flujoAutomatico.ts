// Flujo de un solo paso: con la dirección de una página se analiza todo y se dejan listos las matrices,
// la propuesta de interfaz y el backlog de historias de usuario, sin pasar por formularios.
import { analizarPagina, generarBacklog, proponerInterfaz } from '../../services/api'
import type { PeticionAnalisis } from '../../types/pagina'
import { aplicarAnalisis, describirPantalla, nombrePantalla } from './analisis'
import { construirPeticionBacklog, itemsDesdeRespuesta } from './backlog'
import { PREGUNTAS_RECORRIDO } from './datos'
import { construirPeticionPropuesta, hayAlgoQueProponer, reducerMatrices } from './estado'
import type { EstadoMatrices } from './estado'

export interface ResumenFlujo {
  pantalla: string
  hallazgos: number
  propuesta: boolean
  historias: number
  advertencias: string[]
}

export interface ResultadoFlujo {
  matrices: EstadoMatrices
  resumen: ResumenFlujo
}

/**
 * Analiza la página y devuelve las matrices ya llenas, con la propuesta y el backlog.
 * Si la propuesta o el backlog fallan, el análisis queda igualmente y se pueden pedir después desde su pestaña.
 */
export async function analizarYPreparar(
  peticion: PeticionAnalisis,
  matrices: EstadoMatrices,
  alProgreso: (texto: string) => void,
): Promise<ResultadoFlujo> {
  alProgreso('Analizando la página…')
  const resultado = await analizarPagina(peticion)
  const nombre = nombrePantalla(resultado)
  let siguiente = aplicarAnalisis(matrices, resultado, nombre, new Date().toISOString())

  let propuesta = false
  const pedido = construirPeticionPropuesta(siguiente, [], [], PREGUNTAS_RECORRIDO, {
    pantalla: nombre,
    descripcionPantalla: describirPantalla(resultado.instantanea),
  })
  if (hayAlgoQueProponer(pedido)) {
    alProgreso('Generando la propuesta de interfaz…')
    try {
      const r = await proponerInterfaz(pedido)
      siguiente = reducerMatrices(siguiente, {
        tipo: 'PROPUESTA_GUARDAR',
        propuesta: { ...r, pantalla: nombre, generadaEn: new Date().toISOString() },
      })
      propuesta = true
    } catch {
      /* se puede pedir después desde su pestaña */
    }
  }

  let historias = 0
  const pedidoBacklog = construirPeticionBacklog(siguiente)
  if (pedidoBacklog) {
    alProgreso('Redactando las historias de usuario…')
    try {
      const r = await generarBacklog(pedidoBacklog)
      const items = itemsDesdeRespuesta(siguiente, r, new Date().toISOString())
      siguiente = reducerMatrices(siguiente, { tipo: 'BACKLOG_GUARDAR', items })
      historias = items.length
    } catch {
      /* se puede pedir después desde su pestaña */
    }
  }

  return {
    matrices: siguiente,
    resumen: { pantalla: nombre, hallazgos: resultado.hallazgos.length, propuesta, historias, advertencias: resultado.advertencias },
  }
}
