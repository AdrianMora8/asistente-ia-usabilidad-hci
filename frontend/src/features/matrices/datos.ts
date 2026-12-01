export interface Heuristica {
  id: number
  nombre: string
  pregunta: string
}

/** Las 10 heurísticas de usabilidad de Nielsen. */
export const HEURISTICAS: Heuristica[] = [
  { id: 1, nombre: 'Visibilidad del estado del sistema', pregunta: '¿El sistema informa en todo momento qué está pasando?' },
  { id: 2, nombre: 'Coincidencia entre el sistema y el mundo real', pregunta: '¿Habla el lenguaje del usuario y sigue convenciones del mundo real?' },
  { id: 3, nombre: 'Control y libertad del usuario', pregunta: '¿Puede deshacer, cancelar y salir de un estado no deseado?' },
  { id: 4, nombre: 'Consistencia y estándares', pregunta: '¿Las mismas cosas se llaman y se ven igual en todo el sistema?' },
  { id: 5, nombre: 'Prevención de errores', pregunta: '¿Evita que el usuario cometa errores antes de que ocurran?' },
  { id: 6, nombre: 'Reconocimiento antes que recuerdo', pregunta: '¿Las opciones y la información están a la vista?' },
  { id: 7, nombre: 'Flexibilidad y eficiencia de uso', pregunta: '¿Sirve igual a novatos y a expertos (atajos, personalización)?' },
  { id: 8, nombre: 'Diseño estético y minimalista', pregunta: '¿Muestra solo lo necesario, sin ruido visual?' },
  { id: 9, nombre: 'Ayudar a reconocer y recuperar errores', pregunta: '¿Los mensajes de error son claros y proponen una solución?' },
  { id: 10, nombre: 'Ayuda y documentación', pregunta: '¿Hay ayuda fácil de encontrar y orientada a tareas?' },
]

export type NivelSeveridad = 0 | 1 | 2 | 3 | 4

export const ETIQUETA_SEVERIDAD: Record<NivelSeveridad, string> = {
  0: '0 · No es un problema',
  1: '1 · Cosmético',
  2: '2 · Menor',
  3: '3 · Mayor',
  4: '4 · Catastrófico',
}

export interface Criterio {
  id: string
  principio: 'Perceptible' | 'Operable' | 'Comprensible' | 'Robusto'
  codigo: string
  nombre: string
}

/** Criterios WCAG 2.2 AA agrupados por los principios POUR (inspección por estándares). */
export const CRITERIOS: Criterio[] = [
  { id: 'p-1', principio: 'Perceptible', codigo: '1.1.1', nombre: 'Alternativas de texto para el contenido no textual' },
  { id: 'p-2', principio: 'Perceptible', codigo: '1.4.1', nombre: 'Uso del color: no es el único medio para transmitir información' },
  { id: 'p-3', principio: 'Perceptible', codigo: '1.4.3', nombre: 'Contraste mínimo del texto (4,5:1)' },
  { id: 'p-4', principio: 'Perceptible', codigo: '1.4.10', nombre: 'Reflujo: se usa sin desplazamiento horizontal a 320 px' },
  { id: 'p-5', principio: 'Perceptible', codigo: '1.4.11', nombre: 'Contraste de componentes y bordes (3:1)' },
  { id: 'o-1', principio: 'Operable', codigo: '2.1.1', nombre: 'Todo se puede operar con el teclado' },
  { id: 'o-2', principio: 'Operable', codigo: '2.4.1', nombre: 'Se pueden saltar los bloques repetidos' },
  { id: 'o-3', principio: 'Operable', codigo: '2.4.3', nombre: 'El orden del foco es lógico' },
  { id: 'o-4', principio: 'Operable', codigo: '2.4.6', nombre: 'Encabezados y etiquetas descriptivos' },
  { id: 'o-5', principio: 'Operable', codigo: '2.4.7', nombre: 'El foco del teclado es visible' },
  { id: 'o-6', principio: 'Operable', codigo: '2.5.8', nombre: 'Tamaño de los objetivos táctiles (mínimo 24 px)' },
  { id: 'c-1', principio: 'Comprensible', codigo: '3.1.1', nombre: 'El idioma de la página está indicado' },
  { id: 'c-2', principio: 'Comprensible', codigo: '3.2.3', nombre: 'La navegación es consistente entre páginas' },
  { id: 'c-3', principio: 'Comprensible', codigo: '3.3.1', nombre: 'Los errores de entrada se identifican en texto' },
  { id: 'c-4', principio: 'Comprensible', codigo: '3.3.2', nombre: 'Los campos tienen etiquetas o instrucciones' },
  { id: 'r-1', principio: 'Robusto', codigo: '4.1.2', nombre: 'Nombre, rol y valor de los componentes (HTML semántico)' },
  { id: 'r-2', principio: 'Robusto', codigo: '4.1.3', nombre: 'Los mensajes de estado se anuncian sin mover el foco' },
]

export const PREGUNTAS_RECORRIDO: string[] = [
  '¿El usuario intentará lograr el efecto correcto?',
  '¿Verá que la acción correcta está disponible?',
  '¿Asociará esa acción con el efecto que busca?',
  '¿Verá que avanza hacia su objetivo (retroalimentación)?',
]

/** Clase visual del chip según la severidad; el texto siempre acompaña al color. */
export function claseSeveridad(nivel: number | null): string {
  if (nivel === null || nivel === 0) return 'chip--neutro'
  if (nivel >= 3) return 'chip--alta'
  return nivel === 2 ? 'chip--media' : 'chip--baja'
}
