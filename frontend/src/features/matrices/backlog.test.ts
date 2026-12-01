import { describe, expect, it } from 'vitest'
import type { RespuestaBacklog } from '../../services/api'
import { construirPeticionBacklog, generarMarkdownBacklog, itemsDesdeRespuesta, MAX_BACKLOG, ordenarBacklog } from './backlog'
import { estadoInicialMatrices } from './estado'
import type { EstadoMatrices, HallazgoHeuristico, ItemBacklog } from './estado'

const h = (n: number, extra: Partial<HallazgoHeuristico> = {}): HallazgoHeuristico => ({
  id: `h${n}`,
  heuristica: 3,
  pantalla: '/login',
  problema: `Problema número ${n}`,
  severidad: 2,
  evidencia: `Evidencia ${n}`,
  mejora: `Mejora ${n}`,
  ...extra,
})

const conHallazgos = (...hs: HallazgoHeuristico[]): EstadoMatrices => ({
  ...estadoInicialMatrices(),
  sistema: { nombre: 'Taller', url: 'https://taller.test' },
  heuristica: hs,
})

const item = (codigo: string, prioridad: ItemBacklog['prioridad'], extra: Partial<ItemBacklog> = {}): ItemBacklog => ({
  codigo,
  hallazgoId: `h-${codigo}`,
  origen: 'mock',
  historiaUsuario: `Historia ${codigo}`,
  criteriosAceptacion: ['Criterio uno'],
  tareasTecnicas: ['Tarea uno'],
  prioridad,
  decision: 'pendiente',
  generadoEn: '2026-12-01T10:00:00Z',
  ...extra,
})

describe('construirPeticionBacklog', () => {
  it('no hay petición si no hay problemas', () => {
    expect(construirPeticionBacklog(estadoInicialMatrices())).toBeNull()
    expect(construirPeticionBacklog(conHallazgos(h(1, { severidad: 0 })))).toBeNull()
  })

  it('manda los hallazgos del más grave al menos grave con su código de la trazabilidad', () => {
    const p = construirPeticionBacklog(conHallazgos(h(1, { severidad: 1 }), h(2, { severidad: 4 })))!
    expect(p.sistema).toEqual({ nombre: 'Taller', url: 'https://taller.test' })
    expect(p.hallazgos.map((x) => [x.codigo, x.severidad])).toEqual([['H-01', 4], ['H-02', 1]])
    expect(p.hallazgos[0]).toMatchObject({ heuristica: 'H3 · Control y libertad del usuario', pantalla: '/login', mejora: 'Mejora 2' })
  })

  it('se limita a los 15 más graves que admite el backend', () => {
    const muchos = Array.from({ length: 20 }, (_, i) => h(i + 1, { severidad: i < 5 ? 4 : 1 }))
    const p = construirPeticionBacklog(conHallazgos(...muchos))!
    expect(p.hallazgos).toHaveLength(MAX_BACKLOG)
    expect(p.hallazgos.slice(0, 5).every((x) => x.severidad === 4)).toBe(true)
  })

  it('usa un nombre por defecto y omite lo vacío', () => {
    const e = { ...conHallazgos(h(1, { evidencia: '', mejora: '', pantalla: '' })), sistema: { nombre: '', url: '' } }
    const p = construirPeticionBacklog(e)!
    expect(p.sistema).toEqual({ nombre: 'Sistema evaluado', url: undefined })
    expect(p.hallazgos[0]).toMatchObject({ evidencia: undefined, mejora: undefined, pantalla: undefined })
  })
})

describe('itemsDesdeRespuesta', () => {
  const e = conHallazgos(h(1, { severidad: 3 }), h(2, { severidad: 2 }))
  const respuesta: RespuestaBacklog = {
    origen: 'gemini',
    historias: [
      { codigo: 'H-01', historiaUsuario: 'Historia 1', criteriosAceptacion: ['c'], tareasTecnicas: ['t'], prioridad: 'alta' },
      { codigo: 'H-99', historiaUsuario: 'No existe', criteriosAceptacion: ['c'], tareasTecnicas: ['t'], prioridad: 'baja' },
    ],
  }

  it('une cada historia con su hallazgo y descarta los códigos que no existen', () => {
    const items = itemsDesdeRespuesta(e, respuesta, '2026-12-01T10:00:00Z')
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ codigo: 'H-01', hallazgoId: 'h1', origen: 'gemini', decision: 'pendiente' })
  })

  it('conserva la decisión de las historias que ya existían', () => {
    const previo = { ...e, backlog: [item('H-01', 'alta', { hallazgoId: 'h1', decision: 'aceptada' })] }
    expect(itemsDesdeRespuesta(previo, respuesta, 'x')[0].decision).toBe('aceptada')
  })
})

describe('ordenarBacklog y Markdown', () => {
  const items = [item('H-03', 'baja'), item('H-02', 'media'), item('H-01', 'alta'), item('H-04', 'alta')]

  it('ordena por prioridad y luego por código sin modificar la lista original', () => {
    expect(ordenarBacklog(items).map((i) => i.codigo)).toEqual(['H-01', 'H-04', 'H-02', 'H-03'])
    expect(items[0].codigo).toBe('H-03')
  })

  it('el Markdown trae casillas, prioridad y la decisión, y omite las descartadas', () => {
    const e = {
      ...conHallazgos(h(1)),
      backlog: [item('H-01', 'alta', { decision: 'aceptada' }), item('H-02', 'media', { decision: 'descartada' })],
    }
    const md = generarMarkdownBacklog(e, new Date(2026, 11, 1))
    expect(md).toContain('# Sprint Backlog: Taller')
    expect(md).toContain('Generado el 01/12/2026')
    expect(md).toContain('- [ ] **H-01 · Prioridad Alta · Aceptada** Historia H-01')
    expect(md).toContain('    - [ ] Criterio uno')
    expect(md).toContain('    - [ ] Tarea uno')
    expect(md).not.toContain('H-02')
  })

  it('sin historias lo dice y un ejemplo se marca como tal', () => {
    const md = generarMarkdownBacklog({ ...estadoInicialMatrices(), ejemplo: true }, new Date(2026, 11, 1))
    expect(md).toContain('_No hay historias en el backlog._')
    expect(md).toContain('Ejemplo: no es una evaluación propia')
  })
})
