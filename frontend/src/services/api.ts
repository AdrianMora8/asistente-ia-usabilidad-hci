import type { EstadoNavegador, PeticionAnalisis, ResultadoAnalisis } from '../types/pagina'
import type {
  AnalisisIA,
  AnalizarObservacionRequest,
  Observacion,
  Participante,
  ResumenIA,
  ResumirEvaluacionRequest,
  Sesion,
  Tarea,
} from '../types/contrato'

const URL_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000'

export class ErrorApi extends Error {
  /** Campo del formulario que causó el error, si el backend lo indicó. */
  campos?: Record<string, string>

  constructor(mensaje: string, campos?: Record<string, string>) {
    super(mensaje)
    this.campos = campos
  }
}

export function construirRequest(
  obs: Observacion,
  participantes: Participante[],
  tareas: Tarea[],
): AnalizarObservacionRequest {
  const participante = participantes.find((p) => p.id === obs.participanteId)
  const tarea = tareas.find((t) => t.id === obs.tareaId)
  return {
    participanteId: obs.participanteId,
    perfilParticipante: participante?.perfil || undefined,
    tareaId: obs.tareaId,
    tareaDescripcion: tarea?.descripcion || undefined,
    resultado: obs.resultado,
    tiempoSegundos: obs.tiempoSegundos,
    numeroErrores: obs.numeroErrores,
    satisfaccion: obs.satisfaccion,
    comentario: obs.comentario,
    problemaDetectado: obs.problemaDetectado || undefined,
  }
}

async function enviar<T>(ruta: string, cuerpo: unknown): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(`${URL_BASE}${ruta}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    })
  } catch {
    throw new ErrorApi(
      'No se pudo conectar con el asistente. Revisa que el backend esté encendido e inténtalo de nuevo.',
    )
  }
  if (!respuesta.ok) {
    throw new ErrorApi(
      respuesta.status === 400
        ? 'Los datos enviados no son válidos. Revisa las observaciones e inténtalo de nuevo.'
        : `El asistente respondió con un error (${respuesta.status}). Inténtalo de nuevo.`,
    )
  }
  return (await respuesta.json()) as T
}

export function analizarObservacion(req: AnalizarObservacionRequest): Promise<AnalisisIA> {
  return enviar<AnalisisIA>('/ai/analizar-observacion', req)
}

export const MAX_OBSERVACIONES_RESUMEN = 50

export function construirResumenRequest(sesion: Sesion): ResumirEvaluacionRequest {
  return {
    observaciones: sesion.observaciones.slice(0, MAX_OBSERVACIONES_RESUMEN).map((o) => ({
      participanteId: o.participanteId,
      tareaId: o.tareaId,
      tareaDescripcion: sesion.tareas.find((t) => t.id === o.tareaId)?.descripcion || undefined,
      resultado: o.resultado,
      tiempoSegundos: o.tiempoSegundos,
      numeroErrores: o.numeroErrores,
      satisfaccion: o.satisfaccion,
      comentario: o.comentario,
      problemaDetectado: o.problemaDetectado || undefined,
      severidad: o.analisisEditado?.severidad,
    })),
  }
}

export function resumirEvaluacion(req: ResumirEvaluacionRequest): Promise<ResumenIA> {
  return enviar<ResumenIA>('/ai/resumen-evaluacion', req)
}

export interface PropuestaInterfazIA {
  origen: 'gemini' | 'mock'
  resumen: string
  cambios: { problema: string; cambio: string; principio: string }[]
  prototipo: { titulo: string; html: string }
}

export function proponerInterfaz(req: unknown): Promise<PropuestaInterfazIA> {
  return enviar<PropuestaInterfazIA>('/ai/propuesta-interfaz', req)
}


/** Llamadas del análisis de páginas: el backend explica en `message` qué salió mal, así que se muestra tal cual. */
async function llamar<T>(metodo: 'GET' | 'POST', ruta: string, cuerpo?: unknown): Promise<T> {
  let respuesta: Response
  try {
    respuesta = await fetch(`${URL_BASE}${ruta}`, {
      method: metodo,
      headers: cuerpo === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })
  } catch {
    throw new ErrorApi(
      'No se pudo conectar con el asistente. Revisa que el backend esté encendido e inténtalo de nuevo.',
    )
  }
  if (!respuesta.ok) {
    let mensaje = `El asistente respondió con un error (${respuesta.status}). Inténtalo de nuevo.`
    let campos: Record<string, string> | undefined
    try {
      const datos = (await respuesta.json()) as { message?: unknown; campos?: Record<string, string> }
      if (typeof datos.message === 'string') mensaje = datos.message
      else if (respuesta.status === 400) mensaje = 'Los datos enviados no son válidos. Revisa los campos e inténtalo de nuevo.'
      campos = datos.campos
    } catch {
      /* respuesta sin cuerpo JSON: se usa el mensaje general */
    }
    throw new ErrorApi(mensaje, campos)
  }
  return (await respuesta.json()) as T
}

export function analizarPagina(req: PeticionAnalisis): Promise<ResultadoAnalisis & { truncada: boolean }> {
  return llamar('POST', '/pagina/analizar', req)
}

export function abrirNavegador(url: string): Promise<EstadoNavegador> {
  return llamar('POST', '/pagina/navegador/abrir', { url })
}

export function estadoNavegador(): Promise<EstadoNavegador> {
  return llamar('GET', '/pagina/navegador/estado')
}

export function cerrarNavegador(): Promise<EstadoNavegador> {
  return llamar('POST', '/pagina/navegador/cerrar', {})
}

export function capturarPantallas(opciones: {
  maxPantallas?: number
  soloActual?: boolean
}): Promise<{ pantallas: ResultadoAnalisis[] }> {
  return llamar('POST', '/pagina/navegador/capturar', opciones)
}

export interface PeticionBacklog {
  sistema: { nombre: string; url?: string }
  hallazgos: {
    codigo: string
    heuristica: string
    pantalla?: string
    problema: string
    severidad: number
    evidencia?: string
    mejora?: string
  }[]
}

export interface RespuestaBacklog {
  origen: 'gemini' | 'mock'
  historias: {
    codigo: string
    historiaUsuario: string
    criteriosAceptacion: string[]
    tareasTecnicas: string[]
    prioridad: 'alta' | 'media' | 'baja'
  }[]
}

export function generarBacklog(req: PeticionBacklog): Promise<RespuestaBacklog> {
  return enviar<RespuestaBacklog>('/ai/backlog-hallazgos', req)
}
