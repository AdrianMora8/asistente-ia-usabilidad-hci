import type {
  AnalisisIA,
  AnalizarObservacionRequest,
  Observacion,
  Participante,
  Tarea,
} from '../types/contrato'

const URL_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3000'

export class ErrorApi extends Error {}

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

export async function analizarObservacion(req: AnalizarObservacionRequest): Promise<AnalisisIA> {
  let respuesta: Response
  try {
    respuesta = await fetch(`${URL_BASE}/ai/analizar-observacion`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    })
  } catch {
    throw new ErrorApi(
      'No se pudo conectar con el asistente. Revisa que el backend esté encendido e inténtalo de nuevo.',
    )
  }
  if (!respuesta.ok) {
    throw new ErrorApi(
      respuesta.status === 400
        ? 'La observación tiene datos inválidos. Revisa los campos e inténtalo de nuevo.'
        : `El asistente respondió con un error (${respuesta.status}). Inténtalo de nuevo.`,
    )
  }
  return (await respuesta.json()) as AnalisisIA
}
