import { describe, expect, it } from 'vitest'
import type { CriterioAuto, HallazgoAuto, InstantaneaPantalla, ResultadoAnalisis } from '../../types/pagina'
import {
  aplicarAnalisis,
  criteriosIncumplidos,
  describirPantalla,
  estructuraDe,
  nombrePantalla,
  pantallaPorEtiqueta,
  quitarPantalla,
} from './analisis'
import { crearEjemploAutoSolucion } from './ejemploAutoSolucion'
import { construirPeticionPropuesta, estadoInicialMatrices, pantallasConProblemas, reducerMatrices } from './estado'
import type { EstadoMatrices, PropuestaGuardada } from './estado'
import { filasTrazabilidad } from './seguimiento'
import { generarMarkdownInforme } from './informe'
import { estadoVacio, reducer } from '../../state/sesion'
import { documentoPrototipo, GUION_NAVEGACION, HUELLA_GUION_NAVEGACION } from './prototipo'
import { PREGUNTAS_RECORRIDO } from './datos'

const FECHA = '2026-12-01T10:00:00.000Z'

function instantanea(parcial: Partial<InstantaneaPantalla> = {}): InstantaneaPantalla {
  return {
    url: 'https://sitio.com/clientes',
    tipoPagina: 'generica',
    titulo: 'Clientes',
    encabezados: ['Clientes'],
    campos: [],
    botones: ['Nuevo cliente'],
    enlaces: [],
    menu: ['Inicio', 'Clientes'],
    tablas: [{ columnas: ['Nombre', 'Correo'] }],
    ...parcial,
  }
}

const hallazgo = (clave: string, parcial: Partial<HallazgoAuto> = {}): HallazgoAuto => ({
  clave,
  heuristica: 6,
  severidad: 3,
  titulo: `Título ${clave}`,
  descripcion: `Descripción ${clave}`,
  evidencia: `Evidencia ${clave}`,
  esfuerzo: 'Bajo',
  mejora: `Mejora ${clave}`,
  ...parcial,
})

const criterio = (codigo: string, estado: CriterioAuto['estado'], nota = `Nota ${codigo}`): CriterioAuto => ({
  codigo,
  nombre: `Criterio ${codigo}`,
  nivel: 'A',
  estado,
  nota,
  mejora: estado === 'no_cumple' ? `Mejora ${codigo}` : undefined,
})

function resultado(parcial: Partial<ResultadoAnalisis> = {}): ResultadoAnalisis {
  return {
    url: 'https://sitio.com/clientes',
    tipoPagina: 'generica',
    instantanea: instantanea(),
    hallazgos: [hallazgo('sin-etiquetas'), hallazgo('sin-lang', { heuristica: 4, severidad: 2 })],
    criterios: [criterio('3.1.1', 'no_cumple'), criterio('1.1.1', 'cumple'), criterio('2.1.1', 'sin_verificar')],
    gestalt: [],
    tareasSugeridas: [],
    advertencias: [],
    medido: false,
    estadisticas: { campos: 0, imagenes: 0, enlaces: 0, botones: 1, encabezados: 1, formularios: 0 },
    ...parcial,
  }
}

const aplicar = (e: EstadoMatrices, r: ResultadoAnalisis) => aplicarAnalisis(e, r, nombrePantalla(r), FECHA)

describe('nombrePantalla', () => {
  it('usa la ruta de la dirección, o el servidor si es la raíz', () => {
    expect(nombrePantalla(resultado())).toBe('/clientes')
    expect(nombrePantalla(resultado({ url: 'https://sitio.com/' }))).toBe('sitio.com')
  })

  it('usa el título cuando el HTML se pegó sin dirección', () => {
    expect(nombrePantalla(resultado({ url: null }))).toBe('Clientes')
    expect(nombrePantalla(resultado({ url: null, instantanea: instantanea({ titulo: '' }) }))).toBe('Página pegada')
  })

  it('no pasa de 100 caracteres', () => {
    expect(nombrePantalla(resultado({ url: `https://sitio.com/${'a'.repeat(300)}` })).length).toBe(100)
  })
})

describe('aplicarAnalisis', () => {
  it('convierte los hallazgos en filas de la matriz heurística con su pantalla', () => {
    const e = aplicar(estadoInicialMatrices(), resultado())
    expect(e.heuristica).toHaveLength(2)
    expect(e.heuristica[0]).toMatchObject({
      id: 'auto:clientes:sin-etiquetas',
      heuristica: 6,
      pantalla: '/clientes',
      severidad: 3,
      auto: true,
      clave: 'sin-etiquetas',
      evidencia: 'Evidencia sin-etiquetas',
      mejora: 'Mejora sin-etiquetas',
    })
    expect(e.heuristica[0].problema).toBe('Título sin-etiquetas. Descripción sin-etiquetas')
  })

  it('respeta los límites de la matriz (problema 400, evidencia 200, mejora 400)', () => {
    const largo = 'x'.repeat(900)
    const e = aplicar(
      estadoInicialMatrices(),
      resultado({ hallazgos: [hallazgo('a', { descripcion: largo, evidencia: largo, mejora: largo })] }),
    )
    expect(e.heuristica[0].problema.length).toBeLessThanOrEqual(400)
    expect(e.heuristica[0].evidencia.length).toBeLessThanOrEqual(200)
    expect(e.heuristica[0].mejora.length).toBeLessThanOrEqual(400)
  })

  it('completa el sistema evaluado solo si estaba vacío', () => {
    const e = aplicar(estadoInicialMatrices(), resultado())
    expect(e.sistema).toEqual({ nombre: 'sitio.com', url: 'https://sitio.com/clientes' })
    const propio = { ...estadoInicialMatrices(), sistema: { nombre: 'Mi sistema', url: 'https://otro.com' } }
    expect(aplicar(propio, resultado()).sistema).toEqual({ nombre: 'Mi sistema', url: 'https://otro.com' })
  })

  it('guarda la pantalla con su estructura y sus criterios', () => {
    const e = aplicar(estadoInicialMatrices(), resultado({ medido: true }))
    expect(e.pantallas).toHaveLength(1)
    expect(e.pantallas![0]).toMatchObject({ nombre: '/clientes', tipoPagina: 'generica', medido: true, analizadaEn: FECHA })
    expect(e.pantallas![0].instantanea.menu).toEqual(['Inicio', 'Clientes'])
  })

  it('al volver a analizar la misma pantalla actualiza sin duplicar y quita lo que ya no aparece', () => {
    const primero = aplicar(estadoInicialMatrices(), resultado())
    const segundo = aplicar(primero, resultado({ hallazgos: [hallazgo('sin-etiquetas', { severidad: 1 })] }))
    expect(segundo.pantallas).toHaveLength(1)
    expect(segundo.heuristica.map((h) => h.clave)).toEqual(['sin-etiquetas'])
    expect(segundo.heuristica[0].severidad).toBe(1)
  })

  it('conserva lo que la persona editó a mano y el seguimiento de la mejora', () => {
    const primero = aplicar(estadoInicialMatrices(), resultado())
    const editado = reducerMatrices(primero, {
      tipo: 'HALLAZGO_GUARDAR',
      hallazgo: { ...primero.heuristica[0], problema: 'Redactado por mí', auto: undefined, clave: undefined },
    })
    const conSeguimiento = reducerMatrices(editado, {
      tipo: 'SEGUIMIENTO_GUARDAR',
      id: editado.heuristica[1].id,
      seguimiento: 'corregido',
      referencia: '#12',
    })
    const otra = aplicar(conSeguimiento, resultado())
    expect(otra.heuristica.find((h) => h.clave === undefined)?.problema).toBe('Redactado por mí')
    expect(otra.heuristica.find((h) => h.clave === 'sin-lang')).toMatchObject({ seguimiento: 'corregido', referencia: '#12' })
  })

  it('no mezcla los hallazgos de dos pantallas', () => {
    const uno = aplicar(estadoInicialMatrices(), resultado())
    const dos = aplicar(uno, resultado({ url: 'https://sitio.com/pagos', instantanea: instantanea({ titulo: 'Pagos' }) }))
    expect(dos.heuristica).toHaveLength(4)
    expect(dos.heuristica.filter((h) => h.pantalla === '/pagos')).toHaveLength(2)
    expect(new Set(dos.heuristica.map((h) => h.id)).size).toBe(4)
  })

  it('llena la matriz de accesibilidad con los criterios que sí tienen equivalente', () => {
    const e = aplicar(estadoInicialMatrices(), resultado())
    expect(e.accesibilidad['c-1']).toMatchObject({ estado: 'no_cumple', mejora: 'Mejora 3.1.1', auto: true })
    expect(e.accesibilidad['c-1'].evidencia).toContain('/clientes: Nota 3.1.1')
    expect(e.accesibilidad['p-1']).toMatchObject({ estado: 'cumple', auto: true })
    // Lo que no se pudo verificar queda sin revisar.
    expect(e.accesibilidad['o-1']).toBeUndefined()
  })

  it('el criterio 1.3.1 se revisa en el 3.3.2 de la matriz', () => {
    const e = aplicar(estadoInicialMatrices(), resultado({ criterios: [criterio('1.3.1', 'no_cumple')] }))
    expect(e.accesibilidad['c-4'].estado).toBe('no_cumple')
  })

  it('nunca pisa un criterio que la persona revisó a mano', () => {
    const manual = {
      ...estadoInicialMatrices(),
      accesibilidad: { 'c-1': { estado: 'cumple' as const, evidencia: 'Lo comprobé yo', mejora: '' } },
    }
    const e = aplicar(manual, resultado())
    expect(e.accesibilidad['c-1']).toEqual({ estado: 'cumple', evidencia: 'Lo comprobé yo', mejora: '' })
  })

  it('«no cumple» en una pantalla manda sobre «cumple» en otra, y se anota en cuál falla', () => {
    const cumple = resultado({ criterios: [criterio('3.1.1', 'cumple')] })
    const falla = resultado({
      url: 'https://sitio.com/pagos',
      instantanea: instantanea({ titulo: 'Pagos' }),
      criterios: [criterio('3.1.1', 'no_cumple')],
    })
    const uno = aplicar(aplicar(estadoInicialMatrices(), cumple), falla)
    expect(uno.accesibilidad['c-1'].estado).toBe('no_cumple')
    expect(uno.accesibilidad['c-1'].evidencia).toContain('/pagos')
    // El orden de los análisis no cambia el resultado.
    const otro = aplicar(aplicar(estadoInicialMatrices(), falla), cumple)
    expect(otro.accesibilidad['c-1'].estado).toBe('no_cumple')
  })

  it('al corregir la página y volver a analizar, el criterio deja de fallar', () => {
    const roto = aplicar(estadoInicialMatrices(), resultado())
    const arreglado = aplicar(roto, resultado({ hallazgos: [], criterios: [criterio('3.1.1', 'cumple')] }))
    expect(arreglado.accesibilidad['c-1']).toMatchObject({ estado: 'cumple', auto: true })
    expect(arreglado.heuristica).toHaveLength(0)
  })
})

describe('quitarPantalla', () => {
  it('quita la pantalla con sus hallazgos automáticos, su propuesta y su aporte a la accesibilidad', () => {
    const base = aplicar(estadoInicialMatrices(), resultado())
    const propuesta: PropuestaGuardada = {
      pantalla: '/clientes',
      origen: 'mock',
      resumen: 'r',
      cambios: [],
      prototipo: { titulo: 't', html: '<p>x</p>' },
      generadaEn: FECHA,
    }
    const conPropuesta = reducerMatrices(base, { tipo: 'PROPUESTA_GUARDAR', propuesta })
    const sin = quitarPantalla(conPropuesta, '/clientes')
    expect(sin.pantallas).toEqual([])
    expect(sin.heuristica).toEqual([])
    expect(sin.propuestas).toBeUndefined()
    expect(sin.propuesta).toBeUndefined()
    expect(sin.accesibilidad).toEqual({})
  })

  it('deja los hallazgos que la persona escribió a mano', () => {
    const base = aplicar(estadoInicialMatrices(), resultado())
    const manual = reducerMatrices(base, {
      tipo: 'HALLAZGO_GUARDAR',
      hallazgo: { id: 'mio', heuristica: 1, pantalla: '/clientes', problema: 'Mío', severidad: 2, evidencia: '', mejora: '' },
    })
    expect(quitarPantalla(manual, '/clientes').heuristica.map((h) => h.id)).toEqual(['mio'])
  })
})

describe('estructura de la pantalla', () => {
  it('toma el menú, los encabezados, los botones y las tablas', () => {
    expect(estructuraDe(instantanea())).toEqual({
      menu: ['Inicio', 'Clientes'],
      encabezados: ['Clientes'],
      campos: [],
      botones: ['Nuevo cliente'],
      tablas: [{ columnas: ['Nombre', 'Correo'] }],
    })
  })

  it('usa la etiqueta de los campos y respeta los límites del backend', () => {
    const e = estructuraDe(
      instantanea({
        menu: Array.from({ length: 20 }, (_, i) => `M${i}`),
        campos: [{ tipo: 'text', nombre: 'correo', etiqueta: '' }],
        botones: ['x'.repeat(200)],
      }),
    )!
    expect(e.menu).toHaveLength(12)
    expect(e.campos).toEqual(['correo'])
    expect(e.botones![0].length).toBeLessThanOrEqual(60)
  })

  it('devuelve nada si la pantalla no tiene estructura', () => {
    expect(estructuraDe(instantanea({ menu: [], encabezados: [], botones: [], tablas: [] }))).toBeUndefined()
    expect(describirPantalla(instantanea({ menu: [], encabezados: [], botones: [], tablas: [] }))).toBe('')
  })

  it('describe la pantalla en una frase corta', () => {
    const texto = describirPantalla(instantanea())
    expect(texto).toContain('Menú: Inicio, Clientes.')
    expect(texto).toContain('Botones: Nuevo cliente.')
    expect(texto).toContain('Tabla con columnas Nombre, Correo.')
    expect(texto.length).toBeLessThanOrEqual(600)
  })
})

describe('pantallaPorEtiqueta', () => {
  const pantallas = [
    ...aplicar(estadoInicialMatrices(), resultado()).pantallas!,
    ...aplicar(estadoInicialMatrices(), resultado({ url: 'https://sitio.com/ordenes', instantanea: instantanea({ titulo: 'Órdenes de trabajo', encabezados: ['Órdenes de trabajo'] }) })).pantallas!,
  ]

  it('encuentra la pantalla por su ruta, título o encabezado, sin importar mayúsculas ni tildes', () => {
    expect(pantallaPorEtiqueta(pantallas, 'Clientes')).toBe('/clientes')
    expect(pantallaPorEtiqueta(pantallas, 'ordenes')).toBe('/ordenes')
    expect(pantallaPorEtiqueta(pantallas, 'Órdenes de trabajo')).toBe('/ordenes')
  })

  it('devuelve null si ninguna coincide', () => {
    expect(pantallaPorEtiqueta(pantallas, 'Reportes')).toBeNull()
    expect(pantallaPorEtiqueta(pantallas, 'a')).toBeNull()
  })
})

describe('propuesta de una pantalla analizada', () => {
  const dos = aplicar(
    aplicar(estadoInicialMatrices(), resultado()),
    resultado({
      url: 'https://sitio.com/pagos',
      instantanea: instantanea({ titulo: 'Pagos', menu: ['Inicio', 'Pagos'], tablas: [] }),
      hallazgos: [hallazgo('sin-h1', { heuristica: 8 })],
      criterios: [criterio('2.4.6', 'no_cumple')],
    }),
  )

  it('lista las pantallas con problemas', () => {
    expect(pantallasConProblemas(dos).sort()).toEqual(['/clientes', '/pagos'])
  })

  it('envía solo los hallazgos y criterios de esa pantalla, junto con su estructura', () => {
    const p = construirPeticionPropuesta(dos, [], [], PREGUNTAS_RECORRIDO, { pantalla: '/clientes' })
    expect(p.hallazgos.map((h) => h.pantalla)).toEqual(['/clientes', '/clientes'])
    expect(p.criterios.map((c) => c.criterio)).toEqual([expect.stringContaining('3.1.1')])
    expect(p.criterios.some((c) => c.criterio.includes('2.4.6'))).toBe(false)
    expect(p.estructura?.menu).toEqual(['Inicio', 'Clientes'])
    expect(p.estructura?.tablas).toEqual([{ columnas: ['Nombre', 'Correo'] }])
  })

  it('cada pantalla pide su propia estructura', () => {
    const p = construirPeticionPropuesta(dos, [], [], PREGUNTAS_RECORRIDO, { pantalla: '/pagos' })
    expect(p.estructura?.menu).toEqual(['Inicio', 'Pagos'])
    expect(p.estructura?.tablas).toEqual([])
    expect(p.criterios.map((c) => c.criterio)).toEqual([expect.stringContaining('2.4.6')])
  })

  it('sin pantallas analizadas no envía estructura', () => {
    expect(construirPeticionPropuesta(estadoInicialMatrices(), [], [], PREGUNTAS_RECORRIDO).estructura).toBeUndefined()
  })

  it('los criterios revisados a mano se envían siempre', () => {
    const conManual = {
      ...dos,
      accesibilidad: { ...dos.accesibilidad, 'p-3': { estado: 'no_cumple' as const, evidencia: 'x', mejora: 'Subir contraste' } },
    }
    const p = construirPeticionPropuesta(conManual, [], [], PREGUNTAS_RECORRIDO, { pantalla: '/pagos' })
    expect(p.criterios.map((c) => c.criterio).join(' ')).toContain('1.4.3')
  })

  it('criteriosIncumplidos usa el nombre de la matriz cuando hay equivalente', () => {
    const [c] = criteriosIncumplidos(dos.pantallas![0])
    expect(c.criterio).toContain('3.1.1')
    expect(c.estado).toBe('no_cumple')
  })
})

describe('reducer de propuestas por pantalla', () => {
  const propuesta = (pantalla: string | undefined, generadaEn: string): PropuestaGuardada => ({
    pantalla,
    origen: 'mock',
    resumen: pantalla ?? 'sin pantalla',
    cambios: [],
    prototipo: { titulo: pantalla ?? 't', html: '<p>x</p>' },
    generadaEn,
  })

  it('guarda una propuesta por pantalla y recuerda la última', () => {
    let e = estadoInicialMatrices()
    e = reducerMatrices(e, { tipo: 'PROPUESTA_GUARDAR', propuesta: propuesta('/a', '2026-12-01T10:00:00Z') })
    e = reducerMatrices(e, { tipo: 'PROPUESTA_GUARDAR', propuesta: propuesta('/b', '2026-12-01T11:00:00Z') })
    expect(Object.keys(e.propuestas!)).toEqual(['/a', '/b'])
    expect(e.propuesta?.pantalla).toBe('/b')
  })

  it('una propuesta sin pantalla no entra al mapa', () => {
    const e = reducerMatrices(estadoInicialMatrices(), { tipo: 'PROPUESTA_GUARDAR', propuesta: propuesta(undefined, FECHA) })
    expect(e.propuestas).toBeUndefined()
    expect(e.propuesta).toBeDefined()
  })

  it('descartar una pantalla deja las demás y recalcula la última', () => {
    let e = estadoInicialMatrices()
    e = reducerMatrices(e, { tipo: 'PROPUESTA_GUARDAR', propuesta: propuesta('/a', '2026-12-01T10:00:00Z') })
    e = reducerMatrices(e, { tipo: 'PROPUESTA_GUARDAR', propuesta: propuesta('/b', '2026-12-01T11:00:00Z') })
    e = reducerMatrices(e, { tipo: 'PROPUESTA_DESCARTAR', pantalla: '/b' })
    expect(Object.keys(e.propuestas!)).toEqual(['/a'])
    expect(e.propuesta?.pantalla).toBe('/a')
    e = reducerMatrices(e, { tipo: 'PROPUESTA_DESCARTAR', pantalla: '/a' })
    expect(e.propuestas).toBeUndefined()
    expect(e.propuesta).toBeUndefined()
  })

  it('descartar sin pantalla borra todas', () => {
    let e = reducerMatrices(estadoInicialMatrices(), { tipo: 'PROPUESTA_GUARDAR', propuesta: propuesta('/a', FECHA) })
    e = reducerMatrices(e, { tipo: 'PROPUESTA_DESCARTAR' })
    expect(e.propuestas).toBeUndefined()
    expect(e.propuesta).toBeUndefined()
  })
})

describe('vista previa navegable', () => {
  it('la huella de la política de seguridad corresponde exactamente al guion', async () => {
    const resumen = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(GUION_NAVEGACION))
    const huella = 'sha256-' + btoa(String.fromCharCode(...new Uint8Array(resumen)))
    expect(HUELLA_GUION_NAVEGACION).toBe(huella)
  })

  it('el documento navegable permite solo ese guion y lo incluye una vez', () => {
    const doc = documentoPrototipo('Pantalla', '<p>hola</p>', { navegable: true })
    expect(doc).toContain(`script-src '${HUELLA_GUION_NAVEGACION}'`)
    expect(doc).toContain(`<script>${GUION_NAVEGACION}</script>`)
    expect(doc.match(/<script>/g)).toHaveLength(1)
    expect(doc).toContain("default-src 'none'")
  })

  it('el documento normal (y el que se descarga) no lleva ningún script', () => {
    const doc = documentoPrototipo('Pantalla', '<p>hola</p>')
    expect(doc).not.toContain('<script')
    expect(doc).not.toContain('script-src')
  })
})

describe('trazabilidad', () => {
  it('ordena por severidad y pone el estado de cada mejora', () => {
    const e = aplicar(estadoInicialMatrices(), resultado())
    const filas = filasTrazabilidad(e.heuristica, [])
    expect(filas.map((f) => f.codigo)).toEqual(['H-01', 'H-02'])
    expect(filas[0].hallazgo.severidad).toBeGreaterThanOrEqual(filas[1].hallazgo.severidad)
    expect(filas.every((f) => f.seguimiento === 'abierto' && f.historia === null)).toBe(true)
  })

  it('no incluye lo que no es un problema (severidad 0)', () => {
    const e = aplicar(estadoInicialMatrices(), resultado())
    const cero = e.heuristica.map((h, i) => (i === 0 ? { ...h, severidad: 0 as const } : h))
    expect(filasTrazabilidad(cero, [])).toHaveLength(1)
  })

  it('no modifica la lista original', () => {
    const e = aplicar(estadoInicialMatrices(), resultado())
    const antes = e.heuristica.map((h) => h.id)
    filasTrazabilidad(e.heuristica, [])
    expect(e.heuristica.map((h) => h.id)).toEqual(antes)
  })

  it('guarda el estado y la referencia de una mejora', () => {
    const e = aplicar(estadoInicialMatrices(), resultado())
    const r = reducerMatrices(e, { tipo: 'SEGUIMIENTO_GUARDAR', id: e.heuristica[0].id, seguimiento: 'corregido', referencia: 'PR #12 ' })
    // Se guarda tal cual se escribe: recortar en cada pulsación impediría teclear espacios.
    expect(r.heuristica[0]).toMatchObject({ seguimiento: 'corregido', referencia: 'PR #12 ' })
    expect(r.heuristica[1].seguimiento).toBeUndefined()
  })
})

describe('ejemplo de AutoSolución', () => {
  const ejemplo = crearEjemploAutoSolucion(FECHA)

  it('trae los 5 hallazgos de la pantalla de acceso y está marcado como ejemplo', () => {
    expect(ejemplo.ejemplo).toBe(true)
    expect(ejemplo.heuristica).toHaveLength(5)
    expect(ejemplo.heuristica.every((h) => h.pantalla === '/login')).toBe(true)
    expect(ejemplo.sistema.nombre).toContain('AutoSolución')
    expect(ejemplo.heuristica.every((h) => h.evidencia.length <= 200 && h.problema.length <= 400)).toBe(true)
  })

  it('no incluye credenciales ni resultados de pruebas con personas', () => {
    const texto = JSON.stringify(ejemplo).toLowerCase()
    expect(texto).not.toContain('password":"')
    expect(ejemplo.recorrido).toEqual([])
  })

  it('permite generar la propuesta de su única pantalla con su estructura', () => {
    const p = construirPeticionPropuesta(ejemplo, [], [], PREGUNTAS_RECORRIDO, { pantalla: '/login' })
    expect(p.hallazgos).toHaveLength(5)
    expect(p.estructura?.botones).toEqual(['Iniciar sesión', 'Instalar aplicación'])
    expect(p.criterios.some((c) => c.criterio.includes('1.4.3'))).toBe(true)
  })

  it('al analizar una página después, deja de ser un ejemplo', () => {
    const e = aplicar(ejemplo, resultado())
    expect(e.ejemplo).toBeUndefined()
  })
})

describe('informe con pantallas analizadas', () => {
  const AHORA = new Date(2026, 11, 1, 10, 0)

  it('lista las pantallas analizadas y avisa si son el ejemplo', () => {
    const md = generarMarkdownInforme(crearEjemploAutoSolucion(FECHA), AHORA)
    expect(md).toContain('## Pantallas analizadas')
    expect(md).toContain('| /login | Inicio de sesión | Contraste y tamaño de controles |')
    expect(md).toContain('> **Ejemplo:**')
  })

  it('sin pantallas analizadas no agrega esa sección', () => {
    expect(generarMarkdownInforme(estadoInicialMatrices(), AHORA)).not.toContain('## Pantallas analizadas')
  })

  it('incluye la propuesta de cada pantalla', () => {
    const base = aplicar(estadoInicialMatrices(), resultado())
    const propuesta = (pantalla: string): PropuestaGuardada => ({
      pantalla,
      origen: 'mock',
      resumen: `Resumen ${pantalla}`,
      cambios: [{ problema: 'P', cambio: 'C', principio: 'N' }],
      prototipo: { titulo: `Título ${pantalla}`, html: '<p>x</p>' },
      generadaEn: FECHA,
    })
    let e = reducerMatrices(base, { tipo: 'PROPUESTA_GUARDAR', propuesta: propuesta('/clientes') })
    e = reducerMatrices(e, { tipo: 'PROPUESTA_GUARDAR', propuesta: propuesta('/pagos') })
    const md = generarMarkdownInforme(e, AHORA)
    expect(md).toContain('**Título /clientes** (/clientes)')
    expect(md).toContain('**Título /pagos** (/pagos)')
    expect(md).toContain('Resumen /clientes')
    expect(md).toContain('Resumen /pagos')
  })
})

describe('tareas sugeridas por el análisis', () => {
  const tareas = [
    { descripcion: 'Encontrar la acción principal', criterioExito: 'En menos de 10 s.' },
    { descripcion: 'Volver o salir', criterioExito: 'Sin perder datos.' },
  ]

  it('se suman al plan con ids nuevos', () => {
    const e = reducer(estadoVacio(), { tipo: 'TAREAS_SUGERIDAS_AGREGAR', tareas })
    expect(e.sesion.tareas.map((t) => t.id)).toEqual(['T1', 'T2'])
    expect(e.sesion.tareas[0]).toMatchObject({ descripcion: 'Encontrar la acción principal', criterioExito: 'En menos de 10 s.' })
  })

  it('no repiten las que ya existen aunque cambien las mayúsculas', () => {
    const una = reducer(estadoVacio(), { tipo: 'TAREAS_SUGERIDAS_AGREGAR', tareas })
    const otra = reducer(una, {
      tipo: 'TAREAS_SUGERIDAS_AGREGAR',
      tareas: [{ descripcion: ' ENCONTRAR LA ACCIÓN PRINCIPAL ', criterioExito: 'x' }, { descripcion: 'Una nueva', criterioExito: 'y' }],
    })
    expect(otra.sesion.tareas.map((t) => t.id)).toEqual(['T1', 'T2', 'T3'])
    expect(otra.sesion.tareas[2].descripcion).toBe('Una nueva')
  })

  it('si no hay nada nuevo devuelve el mismo estado', () => {
    const una = reducer(estadoVacio(), { tipo: 'TAREAS_SUGERIDAS_AGREGAR', tareas })
    expect(reducer(una, { tipo: 'TAREAS_SUGERIDAS_AGREGAR', tareas })).toBe(una)
  })
})
