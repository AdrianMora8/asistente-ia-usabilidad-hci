// Backlog de historias de usuario que sale de los hallazgos de la revisión (no de pruebas con personas).
import type { PeticionBacklog, RespuestaBacklog } from '../../services/api'
import { HEURISTICAS } from './datos'
import type { EstadoMatrices, ItemBacklog } from './estado'
import { filasTrazabilidad } from './seguimiento'

/** El backend admite hasta 15 hallazgos por petición: se toman los más graves. */
export const MAX_BACKLOG = 15

export function construirPeticionBacklog(estado: EstadoMatrices): PeticionBacklog | null {
  const filas = filasTrazabilidad(estado.heuristica, []).slice(0, MAX_BACKLOG)
  if (filas.length === 0) return null
  return {
    sistema: { nombre: estado.sistema.nombre.trim() || 'Sistema evaluado', url: estado.sistema.url.trim() || undefined },
    hallazgos: filas.map(({ codigo, hallazgo: h }) => ({
      codigo,
      heuristica: `H${h.heuristica} · ${HEURISTICAS.find((x) => x.id === h.heuristica)?.nombre ?? ''}`.trim(),
      pantalla: h.pantalla.trim() || undefined,
      problema: h.problema,
      severidad: h.severidad,
      evidencia: h.evidencia.trim() || undefined,
      mejora: h.mejora.trim() || undefined,
    })),
  }
}

/** Convierte la respuesta en ítems del backlog, conservando la decisión de los que ya existían. */
export function itemsDesdeRespuesta(
  estado: EstadoMatrices,
  respuesta: RespuestaBacklog,
  fecha: string,
): ItemBacklog[] {
  const filas = filasTrazabilidad(estado.heuristica, [])
  const previos = new Map((estado.backlog ?? []).map((i) => [i.hallazgoId, i]))
  return respuesta.historias.flatMap((h) => {
    const fila = filas.find((f) => f.codigo === h.codigo)
    if (!fila) return []
    return [
      {
        codigo: h.codigo,
        hallazgoId: fila.hallazgo.id,
        origen: respuesta.origen,
        historiaUsuario: h.historiaUsuario,
        criteriosAceptacion: h.criteriosAceptacion,
        tareasTecnicas: h.tareasTecnicas,
        prioridad: h.prioridad,
        decision: previos.get(fila.hallazgo.id)?.decision ?? 'pendiente',
        generadoEn: fecha,
      },
    ]
  })
}

const ORDEN = { alta: 0, media: 1, baja: 2 } as const

/** Ítems por prioridad (de la más urgente a la menos) y luego por código. */
export function ordenarBacklog(items: ItemBacklog[]): ItemBacklog[] {
  return [...items].sort((a, b) => ORDEN[a.prioridad] - ORDEN[b.prioridad] || a.codigo.localeCompare(b.codigo))
}

const ETIQUETA_PRIORIDAD = { alta: 'Alta', media: 'Media', baja: 'Baja' } as const

/** Markdown del Sprint Backlog con casillas, listo para pegar como issues de GitHub. Las historias descartadas no se incluyen. */
export function generarMarkdownBacklog(estado: EstadoMatrices, ahora: Date): string {
  const items = ordenarBacklog((estado.backlog ?? []).filter((i) => i.decision !== 'descartada'))
  const fecha = `${String(ahora.getDate()).padStart(2, '0')}/${String(ahora.getMonth() + 1).padStart(2, '0')}/${ahora.getFullYear()}`
  const lineas = [
    `# Sprint Backlog: ${estado.sistema.nombre.trim() || 'sistema evaluado'}`,
    '',
    `Generado el ${fecha} a partir de los hallazgos de la revisión de usabilidad y accesibilidad.${estado.ejemplo ? ' **Ejemplo: no es una evaluación propia.**' : ''}`,
    '',
  ]
  if (items.length === 0) return [...lineas, '_No hay historias en el backlog._', ''].join('\n')
  for (const i of items) {
    lineas.push(
      `- [ ] **${i.codigo} · Prioridad ${ETIQUETA_PRIORIDAD[i.prioridad]}${i.decision === 'aceptada' ? ' · Aceptada' : ''}** ${i.historiaUsuario}`,
      '  - Criterios de aceptación:',
      ...i.criteriosAceptacion.map((c) => `    - [ ] ${c}`),
      '  - Tareas técnicas:',
      ...i.tareasTecnicas.map((t) => `    - [ ] ${t}`),
      '',
    )
  }
  return lineas.join('\n')
}
