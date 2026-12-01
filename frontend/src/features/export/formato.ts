import { ETIQUETA_DECISION } from '../../lib/etiquetas'
import type { Decision, Sesion } from '../../types/contrato'

const dos = (n: number) => String(n).padStart(2, '0')

export function formatearFechaISO(iso: string): string {
  const [anio, mes, dia] = iso.split('-')
  if (!anio || !mes || !dia) return iso
  return `${dia}/${mes}/${anio}`
}

export function formatearFechaHora(fecha: Date): string {
  return `${dos(fecha.getDate())}/${dos(fecha.getMonth() + 1)}/${fecha.getFullYear()} ${dos(fecha.getHours())}:${dos(fecha.getMinutes())}`
}

function fechaArchivo(fecha: Date): string {
  return `${fecha.getFullYear()}-${dos(fecha.getMonth() + 1)}-${dos(fecha.getDate())}`
}

export function crearSlug(texto: string): string {
  const slug = texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'proyecto'
}

export function nombreArchivo(sesion: Sesion, extension: 'md' | 'pdf', ahora: Date): string {
  const slug = crearSlug(sesion.proyecto.nombre)
  const prefijo = extension === 'md' ? 'hallazgos' : 'informe-usabilidad'
  return `${prefijo}-${slug}-${fechaArchivo(ahora)}.${extension}`
}

export function textoErrores(n: number): string {
  return `${n} ${n === 1 ? 'error' : 'errores'}`
}
export function textoDecisiones(decisiones?: Decision[]): string {
  return (decisiones ?? [])
    .map((d) => `${ETIQUETA_DECISION[d.tipo]} (${formatearFechaHora(new Date(d.fecha))})`)
    .join('; ')
}
