import type { Nivel, Observacion, Origen, Tarea } from '../../types/contrato'
import type { CriterioAuto, InstantaneaPantalla, ResultadoAnalisis, TipoPagina } from '../../types/pagina'
import { aplicarAnalisis, criteriosIncumplidos, estructuraDe, quitarPantalla } from './analisis'
import { CRITERIOS, HEURISTICAS } from './datos'
import type { NivelSeveridad } from './datos'

export interface SistemaEvaluado {
  nombre: string
  url: string
}

/** Seguimiento de la mejora de un hallazgo, para la matriz de trazabilidad. */
export type EstadoSeguimiento = 'abierto' | 'en_progreso' | 'corregido' | 'validado'

export const ETIQUETA_SEGUIMIENTO: Record<EstadoSeguimiento, string> = {
  abierto: 'Abierto',
  en_progreso: 'En progreso',
  corregido: 'Corregido',
  validado: 'Validado',
}

export interface HallazgoHeuristico {
  id: string
  heuristica: number
  pantalla: string
  problema: string
  severidad: NivelSeveridad
  evidencia: string
  mejora: string
  /** true si lo detectó el análisis automático de una página y nadie lo editó. */
  auto?: boolean
  /** Regla del análisis automático que lo originó (por ejemplo «sin-etiquetas»). */
  clave?: string
  /** Estado de la mejora (si falta se considera abierto). */
  seguimiento?: EstadoSeguimiento
  /** Issue, commit o enlace donde se corrigió. */
  referencia?: string
}

export type EstadoCriterio = 'sin_revisar' | 'cumple' | 'parcial' | 'no_cumple' | 'no_aplica'

export const ETIQUETA_ESTADO_CRITERIO: Record<EstadoCriterio, string> = {
  sin_revisar: 'Sin revisar',
  cumple: 'Cumple',
  parcial: 'Cumple parcialmente',
  no_cumple: 'No cumple',
  no_aplica: 'No aplica',
}

export interface RevisionCriterio {
  estado: EstadoCriterio
  evidencia: string
  mejora: string
  /** true si salió del análisis automático de una página y nadie lo editó. */
  auto?: boolean
}

export interface PasoRecorrido {
  id: string
  tarea: string
  paso: string
  /** true = la respuesta a la pregunta es "sí"; false = hay un problema. Una por pregunta del recorrido. */
  respuestas: boolean[]
  observacion: string
}

export interface CambioPropuesto {
  problema: string
  cambio: string
  principio: string
}

export interface PropuestaGuardada {
  /** Pantalla que se rediseñó (si falta, la propuesta no era de una pantalla concreta). */
  pantalla?: string
  origen: Origen
  resumen: string
  cambios: CambioPropuesto[]
  prototipo: { titulo: string; html: string }
  generadaEn: string
}

export type DecisionBacklog = 'pendiente' | 'aceptada' | 'descartada'

export const ETIQUETA_DECISION_BACKLOG: Record<DecisionBacklog, string> = {
  pendiente: 'Pendiente de revisar',
  aceptada: 'Aceptada',
  descartada: 'Descartada',
}

/** Historia de usuario del backlog que sale de un hallazgo. La persona la acepta o la descarta. */
export interface ItemBacklog {
  /** Código del hallazgo en la matriz de trazabilidad (H-01…). */
  codigo: string
  hallazgoId: string
  origen: Origen
  historiaUsuario: string
  criteriosAceptacion: string[]
  tareasTecnicas: string[]
  prioridad: Nivel
  decision: DecisionBacklog
  generadoEn: string
}

/** Una pantalla revisada con «Analizar página»: su estructura y lo que se midió en ella. */
export interface PantallaAnalizada {
  nombre: string
  url: string | null
  tipoPagina: TipoPagina
  /** true si se midieron contraste y tamaño de controles con el navegador. */
  medido: boolean
  analizadaEn: string
  instantanea: InstantaneaPantalla
  criterios: CriterioAuto[]
}

export interface EstadoMatrices {
  version: 1
  sistema: SistemaEvaluado
  heuristica: HallazgoHeuristico[]
  recorrido: PasoRecorrido[]
  accesibilidad: Record<string, RevisionCriterio>
  /** Última propuesta generada (se conserva por compatibilidad); las de cada pantalla están en `propuestas`. */
  propuesta?: PropuestaGuardada
  /** Una propuesta por pantalla, por el nombre de la pantalla. */
  propuestas?: Record<string, PropuestaGuardada>
  /** Pantallas revisadas con el análisis automático. */
  pantallas?: PantallaAnalizada[]
  /** Historias de usuario generadas a partir de los hallazgos. */
  backlog?: ItemBacklog[]
  /** true si se cargó el ejemplo de AutoSolución: los datos no son de una evaluación propia. */
  ejemplo?: boolean
}

export const CLAVE_MATRICES = 'usabilidad.matrices.v1'

export function estadoInicialMatrices(): EstadoMatrices {
  return { version: 1, sistema: { nombre: '', url: '' }, heuristica: [], recorrido: [], accesibilidad: {} }
}

export type AccionMatrices =
  | { tipo: 'SISTEMA_GUARDAR'; sistema: SistemaEvaluado }
  | { tipo: 'HALLAZGO_GUARDAR'; hallazgo: HallazgoHeuristico }
  | { tipo: 'HALLAZGO_ELIMINAR'; id: string }
  | { tipo: 'PASO_GUARDAR'; paso: PasoRecorrido }
  | { tipo: 'PASO_ELIMINAR'; id: string }
  | { tipo: 'CRITERIO_GUARDAR'; id: string; revision: RevisionCriterio }
  | { tipo: 'PROPUESTA_GUARDAR'; propuesta: PropuestaGuardada }
  | { tipo: 'PROPUESTA_DESCARTAR'; pantalla?: string }
  | { tipo: 'ANALISIS_APLICAR'; resultado: ResultadoAnalisis; pantalla: string; fecha: string }
  | { tipo: 'PANTALLA_QUITAR'; pantalla: string }
  | { tipo: 'SEGUIMIENTO_GUARDAR'; id: string; seguimiento: EstadoSeguimiento; referencia: string }
  | { tipo: 'EJEMPLO_CARGAR'; ejemplo: EstadoMatrices }
  | { tipo: 'REEMPLAZAR'; estado: EstadoMatrices }
  | { tipo: 'BACKLOG_GUARDAR'; items: ItemBacklog[] }
  | { tipo: 'BACKLOG_DECIDIR'; codigo: string; decision: DecisionBacklog }
  | { tipo: 'RESTABLECER' }

function upsert<T extends { id: string }>(lista: T[], item: T): T[] {
  return lista.some((x) => x.id === item.id) ? lista.map((x) => (x.id === item.id ? item : x)) : [...lista, item]
}

export function reducerMatrices(estado: EstadoMatrices, accion: AccionMatrices): EstadoMatrices {
  switch (accion.tipo) {
    case 'SISTEMA_GUARDAR':
      return { ...estado, sistema: accion.sistema }
    case 'HALLAZGO_GUARDAR':
      return { ...estado, heuristica: upsert(estado.heuristica, accion.hallazgo) }
    case 'HALLAZGO_ELIMINAR':
      return { ...estado, heuristica: estado.heuristica.filter((h) => h.id !== accion.id) }
    case 'PASO_GUARDAR':
      return { ...estado, recorrido: upsert(estado.recorrido, accion.paso) }
    case 'PASO_ELIMINAR':
      return { ...estado, recorrido: estado.recorrido.filter((p) => p.id !== accion.id) }
    case 'CRITERIO_GUARDAR':
      return { ...estado, accesibilidad: { ...estado.accesibilidad, [accion.id]: accion.revision } }
    case 'PROPUESTA_GUARDAR': {
      const { pantalla } = accion.propuesta
      return {
        ...estado,
        propuesta: accion.propuesta,
        propuestas: pantalla ? { ...estado.propuestas, [pantalla]: accion.propuesta } : estado.propuestas,
      }
    }
    case 'PROPUESTA_DESCARTAR': {
      if (accion.pantalla === undefined) return { ...estado, propuesta: undefined, propuestas: undefined }
      const restantes = Object.fromEntries(Object.entries(estado.propuestas ?? {}).filter(([n]) => n !== accion.pantalla))
      const ultima = Object.values(restantes).sort((a, b) => b.generadaEn.localeCompare(a.generadaEn))[0]
      return {
        ...estado,
        propuesta: estado.propuesta?.pantalla === accion.pantalla ? ultima : estado.propuesta,
        propuestas: Object.keys(restantes).length > 0 ? restantes : undefined,
      }
    }
    case 'ANALISIS_APLICAR':
      return aplicarAnalisis(estado, accion.resultado, accion.pantalla, accion.fecha)
    case 'PANTALLA_QUITAR':
      return quitarPantalla(estado, accion.pantalla)
    case 'SEGUIMIENTO_GUARDAR':
      return {
        ...estado,
        heuristica: estado.heuristica.map((h) =>
          h.id === accion.id ? { ...h, seguimiento: accion.seguimiento, referencia: accion.referencia } : h,
        ),
      }
    case 'EJEMPLO_CARGAR':
      return accion.ejemplo
    case 'REEMPLAZAR':
      return accion.estado
    case 'BACKLOG_GUARDAR':
      return { ...estado, backlog: accion.items.length > 0 ? accion.items : undefined }
    case 'BACKLOG_DECIDIR':
      return {
        ...estado,
        backlog: estado.backlog?.map((i) => (i.codigo === accion.codigo ? { ...i, decision: accion.decision } : i)),
      }
    case 'RESTABLECER':
      return estadoInicialMatrices()
  }
}

export interface FilaHeuristica {
  id: number
  nombre: string
  problemas: number
  severidadMaxima: number | null
  severidadPromedio: number | null
}

export function resumenHeuristica(hallazgos: HallazgoHeuristico[]): FilaHeuristica[] {
  return HEURISTICAS.map((h) => {
    const suyos = hallazgos.filter((x) => x.heuristica === h.id)
    const severidades: number[] = suyos.map((x) => x.severidad)
    return {
      id: h.id,
      nombre: h.nombre,
      problemas: suyos.length,
      severidadMaxima: severidades.length === 0 ? null : Math.max(...severidades),
      severidadPromedio:
        severidades.length === 0
          ? null
          : Math.round((severidades.reduce((a, b) => a + b, 0) / severidades.length) * 10) / 10,
    }
  })
}

export function revisionDe(estado: EstadoMatrices, id: string): RevisionCriterio {
  return estado.accesibilidad[id] ?? { estado: 'sin_revisar', evidencia: '', mejora: '' }
}

export function resumenAccesibilidad(estado: EstadoMatrices): Record<EstadoCriterio, number> {
  const cuenta: Record<EstadoCriterio, number> = { sin_revisar: 0, cumple: 0, parcial: 0, no_cumple: 0, no_aplica: 0 }
  for (const c of CRITERIOS) cuenta[revisionDe(estado, c.id).estado] += 1
  return cuenta
}

export function pasoConProblemas(p: PasoRecorrido): boolean {
  return p.respuestas.some((r) => !r)
}

export interface EstructuraPantalla {
  menu?: string[]
  encabezados?: string[]
  campos?: string[]
  botones?: string[]
  tablas?: { columnas: string[] }[]
}

export interface PeticionPropuesta {
  sistema: { nombre: string; url?: string }
  /** Pantalla que se rediseña: la propuesta solo atiende lo evaluado en ella. */
  pantalla?: string
  /** Cómo es hoy esa pantalla, para conservar su estructura. */
  descripcionPantalla?: string
  /** Menú, encabezados, campos, botones y tablas de la pantalla analizada. */
  estructura?: EstructuraPantalla
  hallazgos: { heuristica: string; pantalla?: string; problema: string; severidad: number; mejora?: string }[]
  criterios: { criterio: string; estado: 'parcial' | 'no_cumple'; mejora?: string }[]
  tareas: { tarea: string; resultado: Observacion['resultado']; comentario: string }[]
}

/** Reúne lo evaluado (heurística, recorrido cognitivo, accesibilidad y pruebas con tareas) para pedir el rediseño. */
export function construirPeticionPropuesta(
  estado: EstadoMatrices,
  observaciones: Observacion[],
  tareas: Tarea[],
  preguntas: string[],
  opciones: { pantalla?: string; descripcionPantalla?: string } = {},
): PeticionPropuesta {
  const { pantalla, descripcionPantalla } = opciones
  const analizada = pantalla ? estado.pantallas?.find((p) => p.nombre === pantalla) : undefined
  const hallazgos = estado.heuristica
    .filter((h) => h.severidad > 0)
    .filter((h) => !pantalla || h.pantalla === pantalla)
    .map((h) => {
      const info = HEURISTICAS.find((x) => x.id === h.heuristica)
      return {
        heuristica: `H${h.heuristica} · ${info?.nombre ?? ''}`.trim(),
        pantalla: h.pantalla || undefined,
        problema: h.problema,
        severidad: h.severidad,
        mejora: h.mejora || undefined,
      }
    })

  const delRecorrido = estado.recorrido
    .filter(pasoConProblemas)
    .filter((p) => !pantalla || p.tarea === pantalla)
    .map((p) => {
    const fallos = p.respuestas.flatMap((r, i) => (r ? [] : [preguntas[i]]))
    return {
      heuristica: 'Recorrido cognitivo',
      pantalla: p.tarea || undefined,
      problema: `Paso «${p.paso}»: ${fallos.join(' ')}${p.observacion ? ` ${p.observacion}` : ''}`.slice(0, 400),
      severidad: 2,
      mejora: undefined,
    }
  })

  // Con una pantalla analizada, sus criterios son los suyos: los del análisis de otras pantallas no se mezclan.
  const criterios: PeticionPropuesta['criterios'] = CRITERIOS.flatMap((c) => {
    const r = revisionDe(estado, c.id)
    if (r.auto && analizada) return []
    return r.estado === 'parcial' || r.estado === 'no_cumple'
      ? [{ criterio: `${c.codigo} ${c.nombre}`, estado: r.estado, mejora: r.mejora || undefined }]
      : []
  })
  if (analizada) criterios.push(...criteriosIncumplidos(analizada))

  const delasTareas = observaciones
    .filter((o) => o.resultado !== 'si')
    .filter((o) => {
      if (!pantalla) return true
      const descripcion = tareas.find((t) => t.id === o.tareaId)?.descripcion ?? o.tareaId
      return pantalla.includes(descripcion) || pantalla.startsWith(`${o.tareaId}:`)
    })
    .map((o) => ({
      tarea: tareas.find((t) => t.id === o.tareaId)?.descripcion || o.tareaId,
      resultado: o.resultado,
      comentario: o.comentario,
    }))

  return {
    sistema: { nombre: estado.sistema.nombre.trim() || 'Sistema evaluado', url: estado.sistema.url.trim() || undefined },
    pantalla: pantalla || undefined,
    descripcionPantalla: descripcionPantalla?.trim() || undefined,
    estructura: analizada ? estructuraDe(analizada.instantanea) : undefined,
    hallazgos: [...hallazgos, ...delRecorrido].slice(0, 40),
    criterios: criterios.slice(0, 30),
    tareas: delasTareas.slice(0, 30),
  }
}

/** Pantallas con problemas registrados, de la más grave a la menos grave: son las que se pueden rediseñar. */
export function pantallasConProblemas(estado: EstadoMatrices): string[] {
  const peso = new Map<string, number>()
  for (const h of estado.heuristica) {
    if (h.severidad > 0 && h.pantalla.trim()) peso.set(h.pantalla, (peso.get(h.pantalla) ?? 0) + h.severidad)
  }
  for (const p of estado.recorrido) {
    if (pasoConProblemas(p) && p.tarea.trim()) peso.set(p.tarea, (peso.get(p.tarea) ?? 0) + 2)
  }
  return [...peso.entries()].sort((a, b) => b[1] - a[1]).map(([nombre]) => nombre)
}

export function hayAlgoQueProponer(p: PeticionPropuesta): boolean {
  return p.hallazgos.length > 0 || p.criterios.length > 0 || p.tareas.length > 0
}

function esEstadoValido(valor: unknown): valor is EstadoMatrices {
  if (typeof valor !== 'object' || valor === null) return false
  const v = valor as Partial<EstadoMatrices>
  return (
    v.version === 1 &&
    typeof v.sistema?.nombre === 'string' &&
    typeof v.sistema.url === 'string' &&
    Array.isArray(v.heuristica) &&
    Array.isArray(v.recorrido) &&
    typeof v.accesibilidad === 'object' &&
    v.accesibilidad !== null
  )
}

export function cargarMatrices(): EstadoMatrices {
  try {
    const crudo = localStorage.getItem(CLAVE_MATRICES)
    if (crudo) {
      const valor: unknown = JSON.parse(crudo)
      if (esEstadoValido(valor)) return valor
    }
  } catch {
    /* almacenamiento no disponible o datos dañados: se empieza vacío */
  }
  return estadoInicialMatrices()
}

export function guardarMatrices(estado: EstadoMatrices): void {
  try {
    localStorage.setItem(CLAVE_MATRICES, JSON.stringify(estado))
  } catch {
    /* sin almacenamiento: sigue funcionando en memoria */
  }
}
