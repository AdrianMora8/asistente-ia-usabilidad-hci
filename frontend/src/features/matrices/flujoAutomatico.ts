// Flujo de un solo paso: con la dirección de una página se analiza todo y se dejan llenos el proyecto,
// las tareas, las matrices y la propuesta de interfaz, sin pasar por los formularios.
import { analizarPagina, proponerInterfaz } from '../../services/api'
import type { Accion } from '../../state/sesion'
import type { Proyecto, Sesion } from '../../types/contrato'
import type { PeticionAnalisis, ResultadoAnalisis } from '../../types/pagina'
import { aplicarAnalisis, describirPantalla, nombrePantalla } from './analisis'
import { PREGUNTAS_RECORRIDO } from './datos'
import {
  cargarMatrices,
  construirPeticionPropuesta,
  guardarMatrices,
  hayAlgoQueProponer,
  reducerMatrices,
} from './estado'

/** Clave de una sola lectura: indica a qué pestaña de las matrices abrir tras el análisis automático. */
export const CLAVE_VISTA_INICIAL = 'usabilidad.matrices.vista-inicial'

export interface ResumenFlujo {
  pantalla: string
  hallazgos: number
  tareas: number
  propuesta: boolean
  advertencias: string[]
}

const recortar = (texto: string, maximo: number) => (texto.length <= maximo ? texto : texto.slice(0, maximo - 1).trimEnd() + '…')

const fechaLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Datos del proyecto que se pueden deducir del análisis. Solo se rellena lo que está vacío. */
export function proyectoDesdeAnalisis(resultado: ResultadoAnalisis, actual: Proyecto, hoy: Date): Partial<Proyecto> {
  const pantalla = nombrePantalla(resultado)
  let sitio = ''
  try {
    sitio = resultado.url ? new URL(resultado.url).hostname : ''
  } catch {
    /* sin dirección válida */
  }
  const cambios: Partial<Proyecto> = {}
  if (actual.nombre.trim() === '') cambios.nombre = recortar(resultado.instantanea.titulo.trim() || sitio || pantalla, 80)
  if (actual.objetivo.trim() === '') {
    cambios.objetivo = recortar(
      `Evaluar la usabilidad y accesibilidad de ${resultado.url ?? 'la página analizada'} y proponer mejoras priorizadas.`,
      300,
    )
  }
  if (actual.alcance.trim() === '') {
    cambios.alcance = recortar(
      `Pantalla analizada: ${pantalla}. Revisión de expertos con WCAG 2.2 y heurísticas de Nielsen; no incluye pruebas con personas.`,
      300,
    )
  }
  if (!actual.fechaInicio) cambios.fechaInicio = fechaLocal(hoy)
  return cambios
}

interface Contexto {
  sesion: Sesion
  dispatchSesion: (accion: Accion) => void
  alProgreso: (texto: string) => void
}

/**
 * Analiza la página y deja todo preparado: proyecto, tareas sugeridas, matrices y propuesta de interfaz.
 * Si la propuesta falla, lo demás queda guardado igualmente.
 */
export async function analizarYPreparar(peticion: PeticionAnalisis, contexto: Contexto): Promise<ResumenFlujo> {
  const { sesion, dispatchSesion, alProgreso } = contexto
  alProgreso('Analizando la página…')
  const resultado = await analizarPagina(peticion)
  const nombre = nombrePantalla(resultado)
  let matrices = aplicarAnalisis(cargarMatrices(), resultado, nombre, new Date().toISOString())

  // Los datos de ejemplo del asistente no se tocan: solo se completa una sesión propia.
  if (sesion.demo !== true) {
    const cambios = proyectoDesdeAnalisis(resultado, sesion.proyecto, new Date())
    if (Object.keys(cambios).length > 0) dispatchSesion({ tipo: 'ACTUALIZAR_PROYECTO', cambios })
    dispatchSesion({ tipo: 'TAREAS_SUGERIDAS_AGREGAR', tareas: resultado.tareasSugeridas })
  }

  let propuesta = false
  const observaciones = sesion.demo === true ? [] : sesion.observaciones
  const pedido = construirPeticionPropuesta(matrices, observaciones, sesion.tareas, PREGUNTAS_RECORRIDO, {
    pantalla: nombre,
    descripcionPantalla: describirPantalla(resultado.instantanea),
  })
  if (hayAlgoQueProponer(pedido)) {
    alProgreso('Generando la propuesta de interfaz…')
    try {
      const r = await proponerInterfaz(pedido)
      matrices = reducerMatrices(matrices, {
        tipo: 'PROPUESTA_GUARDAR',
        propuesta: { ...r, pantalla: nombre, generadaEn: new Date().toISOString() },
      })
      propuesta = true
    } catch {
      /* la propuesta se puede pedir después desde su pestaña */
    }
  }

  guardarMatrices(matrices)
  try {
    localStorage.setItem(CLAVE_VISTA_INICIAL, propuesta ? 'propuesta' : 'heuristica')
  } catch {
    /* sin almacenamiento: se abre en la pestaña por defecto */
  }
  return {
    pantalla: nombre,
    hallazgos: resultado.hallazgos.length,
    tareas: sesion.demo === true ? 0 : resultado.tareasSugeridas.length,
    propuesta,
    advertencias: resultado.advertencias,
  }
}

/** Lee (y borra) la pestaña con la que debe abrirse Matrices tras el análisis automático. */
export function leerVistaInicial(): string | null {
  try {
    const vista = localStorage.getItem(CLAVE_VISTA_INICIAL)
    if (vista) localStorage.removeItem(CLAVE_VISTA_INICIAL)
    return vista
  } catch {
    return null
  }
}
