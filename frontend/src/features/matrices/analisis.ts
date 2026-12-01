// Lógica del análisis automático de páginas: convierte lo que devuelve el backend en hallazgos de la matriz
// heurística y revisiones de la matriz de accesibilidad, sin pisar lo que la persona ya escribió a mano.
import type { CriterioAuto, InstantaneaPantalla, ResultadoAnalisis } from '../../types/pagina'
import { CRITERIOS } from './datos'
import type { NivelSeveridad } from './datos'
import type {
  EstadoMatrices,
  EstructuraPantalla,
  HallazgoHeuristico,
  PantallaAnalizada,
  RevisionCriterio,
} from './estado'

/**
 * Criterio WCAG del análisis → criterio de nuestra matriz de accesibilidad.
 * Los que no tienen equivalente (1.4.4, 2.4.2 y 3.3.8) siguen apareciendo como hallazgos en la matriz heurística.
 * El 1.3.1 (etiquetas asociadas a los campos) se revisa en el criterio 3.3.2 de la matriz.
 */
export const CRITERIO_EQUIVALENTE: Record<string, string> = {
  '1.1.1': 'p-1',
  '1.3.1': 'c-4',
  '1.4.3': 'p-3',
  '1.4.10': 'p-4',
  '2.1.1': 'o-1',
  '2.4.1': 'o-2',
  '2.4.3': 'o-3',
  '2.4.6': 'o-4',
  '2.5.8': 'o-6',
  '3.1.1': 'c-1',
  '3.3.1': 'c-3',
  '3.3.2': 'c-4',
  '4.1.2': 'r-1',
  '4.1.3': 'r-2',
}

const MAX_PANTALLA = 100

const slug = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const quitarAcentos = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()

const recortar = (texto: string, maximo: number) => (texto.length <= maximo ? texto : texto.slice(0, maximo - 1).trimEnd() + '…')

/** Nombre corto de la pantalla: su ruta («/login»), o el título cuando el HTML se pegó sin dirección. */
export function nombrePantalla(resultado: Pick<ResultadoAnalisis, 'url' | 'instantanea'>): string {
  if (resultado.url) {
    try {
      const u = new URL(resultado.url)
      return recortar(u.pathname === '/' ? u.hostname : u.pathname, MAX_PANTALLA)
    } catch {
      /* dirección inválida: se usa el título */
    }
  }
  return recortar(resultado.instantanea.titulo.trim() || 'Página pegada', MAX_PANTALLA)
}

const prefijoPantalla = (nombre: string) => `auto:${slug(nombre)}:`

function hostDe(url: string | null): string {
  if (!url) return ''
  try {
    return new URL(url).hostname
  } catch {
    return ''
  }
}

function hallazgoDe(nombre: string, h: ResultadoAnalisis['hallazgos'][number]): HallazgoHeuristico {
  return {
    id: prefijoPantalla(nombre) + h.clave,
    heuristica: h.heuristica,
    pantalla: nombre,
    problema: recortar(`${h.titulo}. ${h.descripcion}`, 400),
    severidad: Math.min(Math.max(h.severidad, 1), 4) as NivelSeveridad,
    evidencia: recortar(h.evidencia, 200),
    mejora: recortar(h.mejora, 400),
    auto: true,
    clave: h.clave,
  }
}

function revisionManual(r: RevisionCriterio | undefined): boolean {
  return Boolean(r && !r.auto && (r.estado !== 'sin_revisar' || r.evidencia.trim() !== '' || r.mejora.trim() !== ''))
}

/**
 * Rehace las revisiones automáticas de accesibilidad a partir de las pantallas analizadas.
 * Lo que la persona revisó a mano nunca se toca; «no cumple» en una pantalla manda sobre «cumple» en otra.
 */
function recalcularCriterios(estado: EstadoMatrices): Record<string, RevisionCriterio> {
  const resultado: Record<string, RevisionCriterio> = {}
  for (const [id, r] of Object.entries(estado.accesibilidad)) if (!r.auto) resultado[id] = r

  const juntos = new Map<string, { estado: 'cumple' | 'no_cumple'; notas: string[]; mejora: string }>()
  for (const pantalla of estado.pantallas ?? []) {
    for (const c of pantalla.criterios) {
      const id = CRITERIO_EQUIVALENTE[c.codigo]
      if (!id || c.estado === 'sin_verificar' || revisionManual(resultado[id])) continue
      const nota = `${pantalla.nombre}: ${c.nota}`
      const actual = juntos.get(id)
      if (c.estado === 'no_cumple') {
        if (!actual || actual.estado === 'cumple') juntos.set(id, { estado: 'no_cumple', notas: [nota], mejora: c.mejora ?? '' })
        else actual.notas.push(nota)
      } else if (!actual) juntos.set(id, { estado: 'cumple', notas: [nota], mejora: '' })
      else if (actual.estado === 'cumple') actual.notas.push(nota)
    }
  }
  for (const [id, v] of juntos) {
    resultado[id] = {
      estado: v.estado,
      evidencia: recortar(`Análisis automático · ${v.notas.join(' · ')}`, 500),
      mejora: v.mejora,
      auto: true,
    }
  }
  return resultado
}

/** Suma (o actualiza) una pantalla analizada: sus hallazgos, sus criterios y su estructura. */
export function aplicarAnalisis(
  estado: EstadoMatrices,
  resultado: ResultadoAnalisis,
  nombre: string,
  fecha: string,
): EstadoMatrices {
  const prefijo = prefijoPantalla(nombre)
  const nuevos = resultado.hallazgos.map((h) => hallazgoDe(nombre, h))
  const vigentes = new Set(nuevos.map((h) => h.id))

  // Los hallazgos automáticos de esa pantalla que ya no aparecen se quitan; los que la persona editó se conservan.
  const lista = estado.heuristica.filter((h) => !(h.auto && h.id.startsWith(prefijo) && !vigentes.has(h.id)))
  for (const nuevo of nuevos) {
    const i = lista.findIndex((h) => h.id === nuevo.id)
    if (i === -1) lista.push(nuevo)
    else if (lista[i].auto) lista[i] = { ...nuevo, seguimiento: lista[i].seguimiento, referencia: lista[i].referencia }
  }

  const pantalla: PantallaAnalizada = {
    nombre,
    url: resultado.url,
    tipoPagina: resultado.tipoPagina,
    medido: resultado.medido,
    analizadaEn: fecha,
    instantanea: resultado.instantanea,
    criterios: resultado.criterios,
  }
  const previas = estado.pantallas ?? []
  const pantallas = previas.some((p) => p.nombre === nombre)
    ? previas.map((p) => (p.nombre === nombre ? pantalla : p))
    : [...previas, pantalla]

  const siguiente: EstadoMatrices = {
    ...estado,
    ejemplo: undefined,
    sistema: {
      nombre: estado.sistema.nombre.trim() ? estado.sistema.nombre : recortar(hostDe(resultado.url) || nombre, 100),
      url: estado.sistema.url.trim() ? estado.sistema.url : recortar(resultado.url ?? '', 200),
    },
    heuristica: lista,
    pantallas,
  }
  return { ...siguiente, accesibilidad: recalcularCriterios(siguiente) }
}

/** Quita una pantalla analizada con sus hallazgos automáticos, su propuesta y su aporte a la accesibilidad. */
export function quitarPantalla(estado: EstadoMatrices, nombre: string): EstadoMatrices {
  const prefijo = prefijoPantalla(nombre)
  const propuestas = Object.fromEntries(Object.entries(estado.propuestas ?? {}).filter(([n]) => n !== nombre))
  const siguiente: EstadoMatrices = {
    ...estado,
    heuristica: estado.heuristica.filter((h) => !(h.auto && h.id.startsWith(prefijo))),
    pantallas: (estado.pantallas ?? []).filter((p) => p.nombre !== nombre),
    propuestas: Object.keys(propuestas).length > 0 ? propuestas : undefined,
    propuesta: estado.propuesta?.pantalla === nombre ? undefined : estado.propuesta,
  }
  return { ...siguiente, accesibilidad: recalcularCriterios(siguiente) }
}

/** Criterios WCAG que la pantalla no cumple, listos para pedir el rediseño. */
export function criteriosIncumplidos(
  pantalla: PantallaAnalizada,
): { criterio: string; estado: 'no_cumple'; mejora?: string }[] {
  return pantalla.criterios
    .filter((c: CriterioAuto) => c.estado === 'no_cumple')
    .map((c) => {
      const id = CRITERIO_EQUIVALENTE[c.codigo]
      const propio = CRITERIOS.find((x) => x.id === id && x.codigo === c.codigo)
      return {
        criterio: recortar(`${c.codigo} ${propio?.nombre ?? c.nombre}`, 120),
        estado: 'no_cumple' as const,
        mejora: c.mejora ? recortar(c.mejora, 400) : undefined,
      }
    })
}

const lista = (valores: string[], max: number, largo: number) =>
  valores
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, max)
    .map((v) => recortar(v, largo))

/** Estructura de la pantalla para el pedido de propuesta (el backend la limita igual). */
export function estructuraDe(i: InstantaneaPantalla): EstructuraPantalla | undefined {
  const tablas = i.tablas
    .map((t) => ({ columnas: lista(t.columnas, 8, 60) }))
    .filter((t) => t.columnas.length > 0)
    .slice(0, 3)
  const estructura: EstructuraPantalla = {
    menu: lista(i.menu, 12, 60),
    encabezados: lista(i.encabezados, 8, 100),
    campos: lista(
      i.campos.map((c) => c.etiqueta || c.nombre),
      12,
      60,
    ),
    botones: lista(i.botones, 8, 60),
    tablas,
  }
  const vacia = Object.values(estructura).every((v) => v.length === 0)
  return vacia ? undefined : estructura
}

/** Describe la pantalla en una frase corta para el cuadro «Cómo es hoy esa pantalla». */
export function describirPantalla(i: InstantaneaPantalla): string {
  const e = estructuraDe(i)
  if (!e) return ''
  const partes = [
    e.menu?.length ? `Menú: ${e.menu.join(', ')}.` : '',
    e.encabezados?.length ? `Encabezado principal: ${e.encabezados[0]}.` : '',
    e.campos?.length ? `Campos: ${e.campos.join(', ')}.` : '',
    e.botones?.length ? `Botones: ${e.botones.join(', ')}.` : '',
    ...(e.tablas ?? []).map((t) => `Tabla con columnas ${t.columnas.join(', ')}.`),
  ].filter(Boolean)
  return recortar(partes.join(' '), 600)
}

/** Pantalla a la que lleva una opción del menú de la propuesta, o null si ninguna coincide. */
export function pantallaPorEtiqueta(pantallas: PantallaAnalizada[], etiqueta: string): string | null {
  const buscada = quitarAcentos(etiqueta)
  if (buscada.length < 2) return null
  const nombres = (p: PantallaAnalizada) =>
    [p.nombre, p.instantanea.titulo, p.instantanea.encabezados[0] ?? '', p.nombre.split('/').filter(Boolean).pop() ?? '']
      .map(quitarAcentos)
      .filter((n) => n.length >= 2)
  const exacta = pantallas.find((p) => nombres(p).includes(buscada))
  if (exacta) return exacta.nombre
  const parcial = pantallas.find((p) => nombres(p).some((n) => n.includes(buscada) || buscada.includes(n)))
  return parcial?.nombre ?? null
}
