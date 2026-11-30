import type { Observacion, VersionEvaluada } from '../../types/contrato'
import { formatearFechaHora } from '../export/formato'
import { ETIQUETA_VERSION, puntajeSus } from './sus'
import type { RespuestaSus } from './sus'

export const VERSIONES: VersionEvaluada[] = ['inicial', 'final']

export interface MetricasVersion {
  version: VersionEvaluada
  observaciones: number
  participantes: number
  tasaExito: number | null
  tiempoPromedio: number | null
  tiempoMediana: number | null
  erroresPorTarea: number | null
  satisfaccionPromedio: number | null
  susPromedio: number | null
  susParticipantes: number
}

export interface FilaComparacion {
  indicador: string
  inicial: string
  final: string
  diferencia: string
}

/** Las observaciones antiguas, sin versión, se cuentan como versión final. */
export function versionDe(o: Observacion): VersionEvaluada {
  return o.version ?? 'final'
}

function redondear(n: number, decimales: number): number {
  const factor = 10 ** decimales
  return Math.round(n * factor) / factor
}

export function promedio(valores: number[], decimales = 1): number | null {
  return valores.length === 0 ? null : redondear(valores.reduce((a, b) => a + b, 0) / valores.length, decimales)
}

export function mediana(valores: number[], decimales = 1): number | null {
  if (valores.length === 0) return null
  const orden = [...valores].sort((a, b) => a - b)
  const medio = Math.floor(orden.length / 2)
  return redondear(orden.length % 2 === 1 ? orden[medio] : (orden[medio - 1] + orden[medio]) / 2, decimales)
}

export function metricasPorVersion(observaciones: Observacion[], respuestasSus: RespuestaSus[]): MetricasVersion[] {
  return VERSIONES.map((version) => {
    const obs = observaciones.filter((o) => versionDe(o) === version)
    const sus = respuestasSus.filter((r) => r.version === version)
    return {
      version,
      observaciones: obs.length,
      participantes: new Set(obs.map((o) => o.participanteId)).size,
      // Éxito = tarea completada sin ayuda; "con ayuda" no cuenta como éxito.
      tasaExito: obs.length === 0 ? null : redondear((obs.filter((o) => o.resultado === 'si').length / obs.length) * 100, 0),
      tiempoPromedio: promedio(obs.map((o) => o.tiempoSegundos), 1),
      tiempoMediana: mediana(obs.map((o) => o.tiempoSegundos), 1),
      erroresPorTarea: promedio(obs.map((o) => o.numeroErrores), 2),
      satisfaccionPromedio: promedio(
        obs.flatMap((o) => (o.satisfaccion === undefined ? [] : [o.satisfaccion])),
        1,
      ),
      susPromedio: promedio(sus.map((r) => puntajeSus(r.respuestas)), 1),
      susParticipantes: sus.length,
    }
  })
}

function texto(valor: number | null, unidad = ''): string {
  return valor === null ? '—' : `${valor}${unidad}`
}

function diferencia(inicial: number | null, final: number | null, unidad = ''): string {
  if (inicial === null || final === null) return '—'
  const d = redondear(final - inicial, 2)
  return `${d > 0 ? '+' : ''}${d}${unidad}`
}

export function filasComparacion([ini, fin]: MetricasVersion[]): FilaComparacion[] {
  const fila = (
    indicador: string,
    a: number | null,
    b: number | null,
    unidad = '',
    unidadDiferencia = unidad,
  ): FilaComparacion => ({
    indicador,
    inicial: texto(a, unidad),
    final: texto(b, unidad),
    diferencia: diferencia(a, b, unidadDiferencia),
  })
  return [
    fila('Observaciones (tareas intentadas)', ini.observaciones, fin.observaciones),
    fila('Participantes distintos', ini.participantes, fin.participantes),
    fila('Tasa de éxito (sin ayuda)', ini.tasaExito, fin.tasaExito, ' %', ' pts'),
    fila('Tiempo promedio por tarea', ini.tiempoPromedio, fin.tiempoPromedio, ' s'),
    fila('Tiempo mediano por tarea', ini.tiempoMediana, fin.tiempoMediana, ' s'),
    fila('Errores por tarea (promedio)', ini.erroresPorTarea, fin.erroresPorTarea),
    fila('Satisfacción por tarea (1–5)', ini.satisfaccionPromedio, fin.satisfaccionPromedio),
    {
      indicador: 'Puntaje SUS (0–100)',
      inicial: ini.susPromedio === null ? '—' : `${ini.susPromedio} (n=${ini.susParticipantes})`,
      final: fin.susPromedio === null ? '—' : `${fin.susPromedio} (n=${fin.susParticipantes})`,
      diferencia: diferencia(ini.susPromedio, fin.susPromedio, ' pts'),
    },
  ]
}

/** Avisos sobre la solidez de la comparación (tamaño de muestra y datos faltantes). */
export function advertencias(metricas: MetricasVersion[]): string[] {
  const avisos: string[] = []
  for (const m of metricas) {
    const nombre = ETIQUETA_VERSION[m.version].toLowerCase()
    if (m.observaciones === 0) {
      avisos.push(`Aún no hay observaciones de la ${nombre}.`)
    } else if (m.participantes < 3) {
      avisos.push(
        `La ${nombre} tiene solo ${m.participantes} ${m.participantes === 1 ? 'participante' : 'participantes'}: la muestra es muy pequeña.`,
      )
    }
    if (m.susParticipantes === 0) avisos.push(`No hay cuestionarios SUS de la ${nombre}.`)
  }
  return avisos
}

export interface Correccion {
  id: string
  hallazgo: string
  correccion: string
  evidencia: string
}

export interface ContextoComparacion {
  condiciones: string
  limitaciones: string
  correcciones: Correccion[]
}

export const CONTEXTO_VACIO: ContextoComparacion = { condiciones: '', limitaciones: '', correcciones: [] }

export const CLAVE_COMPARACION = 'usabilidad.comparacion.v1'

export function cargarContexto(): ContextoComparacion {
  try {
    const crudo = localStorage.getItem(CLAVE_COMPARACION)
    if (!crudo) return CONTEXTO_VACIO
    const v = JSON.parse(crudo) as Partial<ContextoComparacion>
    if (typeof v.condiciones !== 'string' || typeof v.limitaciones !== 'string' || !Array.isArray(v.correcciones)) {
      return CONTEXTO_VACIO
    }
    const correcciones = v.correcciones.filter(
      (c): c is Correccion =>
        typeof c === 'object' &&
        c !== null &&
        typeof c.id === 'string' &&
        typeof c.hallazgo === 'string' &&
        typeof c.correccion === 'string' &&
        typeof c.evidencia === 'string',
    )
    return { condiciones: v.condiciones, limitaciones: v.limitaciones, correcciones }
  } catch {
    return CONTEXTO_VACIO
  }
}

export function guardarContexto(contexto: ContextoComparacion): void {
  try {
    localStorage.setItem(CLAVE_COMPARACION, JSON.stringify(contexto))
  } catch {
    /* sin acceso al almacenamiento: los datos siguen en memoria */
  }
}

const celda = (t: string) => (t.trim() === '' ? '—' : t.replace(/\|/g, '\\|').replace(/\r?\n/g, ' '))

export function generarMarkdownComparacion(
  metricas: MetricasVersion[],
  contexto: ContextoComparacion,
  ahora: Date,
  demo = false,
): string {
  const lineas: string[] = [
    '# Comparación entre la versión inicial y la final',
    '',
    `Generado: ${formatearFechaHora(ahora)}`,
    '',
  ]
  if (demo) {
    lineas.push('> **Datos de demostración:** esta comparación se generó con datos de ejemplo, no con resultados reales.', '')
  }
  lineas.push(
    '## Métricas',
    '',
    '| Indicador | Versión inicial | Versión final | Diferencia (final − inicial) |',
    '|---|---|---|---|',
    ...filasComparacion(metricas).map((f) => `| ${f.indicador} | ${f.inicial} | ${f.final} | ${f.diferencia} |`),
    '',
    '## Contexto de la comparación',
    '',
    '**Condiciones de las pruebas y diferencias entre ellas:**',
    '',
    contexto.condiciones.trim() || '_No registrado._',
    '',
    '**Limitaciones:**',
    '',
    contexto.limitaciones.trim() || '_No registrado._',
    '',
    '## Correcciones validadas',
    '',
  )
  if (contexto.correcciones.length === 0) {
    lineas.push('_No se registraron correcciones._', '')
  } else {
    lineas.push(
      '| Hallazgo | Corrección | Evidencia |',
      '|---|---|---|',
      ...contexto.correcciones.map((c) => `| ${celda(c.hallazgo)} | ${celda(c.correccion)} | ${celda(c.evidencia)} |`),
      '',
    )
  }
  lineas.push(
    '## Notas',
    '',
    '- Éxito = tarea completada sin ayuda; una tarea "con ayuda" no cuenta como exitosa.',
    '- Las observaciones sin versión registrada se cuentan como versión final.',
    '- Una diferencia entre versiones no demuestra por sí sola que el cambio se deba a las mejoras: hay que considerar el tamaño de la muestra y las condiciones de cada prueba.',
    '',
  )
  const avisos = advertencias(metricas)
  if (avisos.length > 0) lineas.push('**Advertencias sobre la muestra:**', '', ...avisos.map((a) => `- ${a}`), '')
  return lineas.join('\n')
}
