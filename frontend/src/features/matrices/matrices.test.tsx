import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { SesionProvider } from '../../state/SesionContext'
import { estadoDemo, estadoVacio } from '../../state/sesion'
import type { Estado } from '../../state/sesion'
import { descargarArchivo } from '../export/descargas'
import { CRITERIOS, PREGUNTAS_RECORRIDO } from './datos'
import {
  CLAVE_MATRICES,
  cargarMatrices,
  construirPeticionPropuesta,
  estadoInicialMatrices,
  hayAlgoQueProponer,
  pasoConProblemas,
  reducerMatrices,
  resumenAccesibilidad,
  resumenHeuristica,
} from './estado'
import type { EstadoMatrices, HallazgoHeuristico, PasoRecorrido } from './estado'
import { generarMarkdownInforme } from './informe'
import { documentoPrototipo, nombreArchivoPrototipo } from './prototipo'

vi.mock('../export/descargas', () => ({ descargarArchivo: vi.fn(), generarPdf: vi.fn() }))

const hallazgo = (extra: Partial<HallazgoHeuristico> = {}): HallazgoHeuristico => ({
  id: crypto.randomUUID(),
  heuristica: 9,
  pantalla: 'Inicio de sesión',
  problema: 'El error no explica qué hacer',
  severidad: 4,
  evidencia: 'Captura 1',
  mejora: 'Explicar la causa',
  ...extra,
})

const paso = (respuestas: boolean[], extra: Partial<PasoRecorrido> = {}): PasoRecorrido => ({
  id: crypto.randomUUID(),
  tarea: 'Iniciar sesión',
  paso: 'Pulsar Ingresar',
  respuestas,
  observacion: '',
  ...extra,
})

function conDatos(): EstadoMatrices {
  return {
    ...estadoInicialMatrices(),
    sistema: { nombre: 'Autosolución Mecánica', url: 'https://ejemplo.test/login' },
    heuristica: [hallazgo(), hallazgo({ heuristica: 1, severidad: 3, problema: 'Sin mensaje de carga', mejora: '' }), hallazgo({ heuristica: 3, severidad: 0, problema: 'No es problema' })],
    recorrido: [paso([true, false, true, true], { observacion: 'No ve el botón' }), paso([true, true, true, true], { paso: 'Escribir correo' })],
    accesibilidad: {
      'p-3': { estado: 'no_cumple', evidencia: 'Gris sobre blanco', mejora: 'Subir contraste' },
      'o-5': { estado: 'parcial', evidencia: '', mejora: '' },
      'c-1': { estado: 'cumple', evidencia: '', mejora: '' },
    },
  }
}

describe('estado de las matrices', () => {
  it('guarda y reemplaza problemas heurísticos y los elimina', () => {
    const h = hallazgo()
    let e = reducerMatrices(estadoInicialMatrices(), { tipo: 'HALLAZGO_GUARDAR', hallazgo: h })
    e = reducerMatrices(e, { tipo: 'HALLAZGO_GUARDAR', hallazgo: { ...h, problema: 'Texto corregido' } })
    expect(e.heuristica).toHaveLength(1)
    expect(e.heuristica[0].problema).toBe('Texto corregido')
    expect(reducerMatrices(e, { tipo: 'HALLAZGO_ELIMINAR', id: h.id }).heuristica).toHaveLength(0)
  })

  it('guarda el sistema, los criterios, los pasos y la propuesta', () => {
    let e = reducerMatrices(estadoInicialMatrices(), { tipo: 'SISTEMA_GUARDAR', sistema: { nombre: 'X', url: '' } })
    e = reducerMatrices(e, { tipo: 'CRITERIO_GUARDAR', id: 'p-3', revision: { estado: 'cumple', evidencia: '', mejora: '' } })
    const p = paso([true, true, true, true])
    e = reducerMatrices(e, { tipo: 'PASO_GUARDAR', paso: p })
    const propuesta = { origen: 'mock' as const, resumen: 'r', cambios: [], prototipo: { titulo: 't', html: '<p>x</p>' }, generadaEn: '2026-11-30T10:00:00.000Z' }
    e = reducerMatrices(e, { tipo: 'PROPUESTA_GUARDAR', propuesta })
    expect(e.sistema.nombre).toBe('X')
    expect(e.accesibilidad['p-3'].estado).toBe('cumple')
    expect(e.recorrido).toHaveLength(1)
    expect(e.propuesta).toEqual(propuesta)
    expect(reducerMatrices(e, { tipo: 'PROPUESTA_DESCARTAR' }).propuesta).toBeUndefined()
    expect(reducerMatrices(e, { tipo: 'PASO_ELIMINAR', id: p.id }).recorrido).toHaveLength(0)
    expect(reducerMatrices(e, { tipo: 'RESTABLECER' })).toEqual(estadoInicialMatrices())
  })

  it('resume la matriz heurística con la severidad máxima y el promedio', () => {
    const filas = resumenHeuristica([hallazgo({ severidad: 4 }), hallazgo({ severidad: 2 }), hallazgo({ heuristica: 1, severidad: 1 })])
    expect(filas).toHaveLength(10)
    expect(filas[8]).toMatchObject({ id: 9, problemas: 2, severidadMaxima: 4, severidadPromedio: 3 })
    expect(filas[0]).toMatchObject({ problemas: 1, severidadMaxima: 1 })
    expect(filas[4]).toMatchObject({ problemas: 0, severidadMaxima: null, severidadPromedio: null })
  })

  it('cuenta el estado de los criterios de accesibilidad', () => {
    const cuenta = resumenAccesibilidad(conDatos())
    expect(cuenta).toMatchObject({ cumple: 1, parcial: 1, no_cumple: 1, no_aplica: 0 })
    expect(cuenta.sin_revisar).toBe(CRITERIOS.length - 3)
  })

  it('detecta pasos del recorrido con problemas', () => {
    expect(pasoConProblemas(paso([true, false, true, true]))).toBe(true)
    expect(pasoConProblemas(paso([true, true, true, true]))).toBe(false)
  })

  it('ignora datos guardados dañados', () => {
    localStorage.setItem(CLAVE_MATRICES, '{no es json')
    expect(cargarMatrices()).toEqual(estadoInicialMatrices())
    localStorage.setItem(CLAVE_MATRICES, JSON.stringify({ version: 1, sistema: 3 }))
    expect(cargarMatrices()).toEqual(estadoInicialMatrices())
    localStorage.clear()
  })
})

describe('petición de la propuesta de interfaz', () => {
  const sesion = estadoDemo('obs')!.sesion

  it('reúne lo evaluado y omite lo que no es un problema', () => {
    const p = construirPeticionPropuesta(conDatos(), sesion.observaciones, sesion.tareas, PREGUNTAS_RECORRIDO)
    expect(p.sistema).toEqual({ nombre: 'Autosolución Mecánica', url: 'https://ejemplo.test/login' })
    const heur = p.hallazgos.map((h) => h.heuristica)
    expect(heur).toContain('H9 · Ayudar a reconocer y recuperar errores')
    expect(heur).toContain('H1 · Visibilidad del estado del sistema')
    expect(heur.some((h) => h.startsWith('H3'))).toBe(false) // severidad 0
    expect(p.hallazgos.filter((h) => h.heuristica === 'Recorrido cognitivo')).toHaveLength(1)
    expect(p.hallazgos.find((h) => h.heuristica === 'Recorrido cognitivo')!.problema).toContain('Paso «Pulsar Ingresar»')
  })

  it('solo envía los criterios parcial o no cumplidos', () => {
    const p = construirPeticionPropuesta(conDatos(), [], [], PREGUNTAS_RECORRIDO)
    expect(p.criterios).toHaveLength(2)
    expect(p.criterios.find((c) => c.estado === 'no_cumple')).toMatchObject({ criterio: expect.stringContaining('1.4.3'), mejora: 'Subir contraste' })
    expect(p.criterios.find((c) => c.estado === 'parcial')!.mejora).toBeUndefined()
  })

  it('envía las tareas que no se completaron sin ayuda', () => {
    const p = construirPeticionPropuesta(estadoInicialMatrices(), sesion.observaciones, sesion.tareas, PREGUNTAS_RECORRIDO)
    expect(p.tareas).toHaveLength(2)
    expect(p.tareas[0]).toMatchObject({ resultado: 'con_ayuda', tarea: 'Consultar el porcentaje de asistencia' })
  })

  it('usa un nombre por defecto y respeta los límites', () => {
    const muchos = { ...estadoInicialMatrices(), heuristica: Array.from({ length: 60 }, () => hallazgo()) }
    const p = construirPeticionPropuesta(muchos, [], [], PREGUNTAS_RECORRIDO)
    expect(p.sistema.nombre).toBe('Sistema evaluado')
    expect(p.hallazgos).toHaveLength(40)
  })

  it('indica cuándo no hay nada que proponer', () => {
    expect(hayAlgoQueProponer(construirPeticionPropuesta(estadoInicialMatrices(), [], [], PREGUNTAS_RECORRIDO))).toBe(false)
    expect(hayAlgoQueProponer(construirPeticionPropuesta(conDatos(), [], [], PREGUNTAS_RECORRIDO))).toBe(true)
  })
})

describe('informe en Markdown', () => {
  const AHORA = new Date(2026, 10, 30, 22, 0)

  it('incluye las tres matrices y ordena los problemas por severidad', () => {
    const md = generarMarkdownInforme(conDatos(), AHORA)
    expect(md).toContain('- **Sistema evaluado:** Autosolución Mecánica (https://ejemplo.test/login)')
    expect(md).toContain('## 1. Matriz de evaluación heurística (Nielsen)')
    expect(md).toContain('| H9 · Ayudar a reconocer y recuperar errores | 1 | 4 · Catastrófico | 4 |')
    expect(md.indexOf('4 · Catastrófico | Captura 1')).toBeLessThan(md.indexOf('3 · Mayor | Captura 1'))
    expect(md).toContain('1 de 2 pasos con problemas.')
    expect(md).toContain('| Perceptible | 1.4.3 · Contraste mínimo del texto (4,5:1) | No cumple | Gris sobre blanco | Subir contraste |')
    expect(md).toContain('Cumple: 1 · Cumple parcialmente: 1 · No cumple: 1')
    expect(md).toContain('_Aún no se generó una propuesta de interfaz._')
  })

  it('escapa las barras verticales y marca los datos de demostración', () => {
    const e = { ...estadoInicialMatrices(), heuristica: [hallazgo({ problema: 'Botón | oculto' })] }
    const md = generarMarkdownInforme(e, AHORA, true)
    expect(md).toContain('Botón \\| oculto')
    expect(md).toContain('> **Datos de demostración:**')
  })

  it('incluye la propuesta cuando existe', () => {
    const e = {
      ...conDatos(),
      propuesta: {
        origen: 'gemini' as const,
        resumen: 'Se simplifica el acceso.',
        cambios: [{ problema: 'Error confuso', cambio: 'Explicar la causa', principio: 'Nielsen H9' }],
        prototipo: { titulo: 'Inicio mejorado', html: '<p>x</p>' },
        generadaEn: '2026-11-30T20:00:00.000Z',
      },
    }
    const md = generarMarkdownInforme(e, AHORA)
    expect(md).toContain('**Inicio mejorado** · Análisis: Gemini')
    expect(md).toContain('| Error confuso | Explicar la causa | Nielsen H9 |')
  })
})

describe('documento del prototipo', () => {
  it('prohíbe scripts y recursos externos con una política de seguridad', () => {
    const doc = documentoPrototipo('Mi <pantalla>', '<p>hola</p>')
    expect(doc).toContain('Content-Security-Policy')
    expect(doc).toContain("default-src 'none'")
    expect(doc).toContain("form-action 'none'")
    expect(doc).toContain('<title>Mi &lt;pantalla&gt;</title>')
    expect(doc).toContain('<body><p>hola</p></body>')
    expect(doc).toContain('<html lang="es">')
  })

  it('nombra el archivo con el sistema y la fecha', () => {
    expect(nombreArchivoPrototipo('Autosolución Mecánica', new Date(2026, 10, 30))).toBe('prototipo-autosolucion-mecanica-2026-11-30.html')
    expect(nombreArchivoPrototipo('', new Date(2026, 10, 30))).toBe('prototipo-sistema-2026-11-30.html')
  })
})

describe('módulo Matrices y rediseño en la aplicación', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(descargarArchivo).mockClear()
  })
  afterEach(() => vi.restoreAllMocks())

  async function abrir(estado: Estado = estadoVacio()) {
    const user = userEvent.setup()
    render(
      <SesionProvider inicial={estado} persistir={false}>
        <App />
      </SesionProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Matrices y rediseño' }))
    return user
  }

  function guardarEstado(e: EstadoMatrices) {
    localStorage.setItem(CLAVE_MATRICES, JSON.stringify(e))
  }

  it('aparece en la navegación y abre la matriz heurística con sus 10 filas', async () => {
    await abrir()
    expect(screen.getByRole('heading', { name: 'Matriz de evaluación heurística (Nielsen)' })).toBeInTheDocument()
    const tabla = screen.getAllByRole('table')[0]
    expect(within(tabla).getAllByRole('row')).toHaveLength(11)
    expect(screen.getByText('Aún no hay problemas registrados.')).toBeInTheDocument()
  })

  it('valida y registra un problema heurístico y actualiza la matriz', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Agregar problema' }))
    expect(screen.getByText('Describe el problema (entre 3 y 400 caracteres).')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Problema encontrado')).toHaveFocus())

    await user.selectOptions(screen.getByLabelText('Heurística violada'), '9')
    await user.selectOptions(screen.getByLabelText('Severidad'), '4')
    await user.type(screen.getByLabelText('Problema encontrado'), 'El error no explica qué hacer')
    await user.click(screen.getByRole('button', { name: 'Agregar problema' }))

    expect(screen.getByRole('heading', { name: 'Problemas encontrados (1)' })).toBeInTheDocument()
    const fila = screen.getByRole('row', { name: /H9 · Ayudar a reconocer/ })
    expect(fila).toHaveTextContent('4 · Catastrófico')
  })

  it('edita y elimina un problema', async () => {
    guardarEstado({ ...estadoInicialMatrices(), heuristica: [hallazgo({ problema: 'Texto original' })] })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: /^Editar el problema de H9/ }))
    const campo = screen.getByLabelText('Problema encontrado')
    await user.clear(campo)
    await user.type(campo, 'Texto corregido')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(screen.getByText(/Texto corregido/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Eliminar el problema de H9/ }))
    expect(screen.getByText('Aún no hay problemas registrados.')).toBeInTheDocument()
  })

  it('guarda la revisión de un criterio de accesibilidad', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Accesibilidad y estándares' }))
    await user.selectOptions(screen.getByLabelText('Estado del criterio 1.4.3'), 'no_cumple')
    await user.type(screen.getByLabelText('Mejora para el criterio 1.4.3'), 'Subir contraste')
    const guardado = JSON.parse(localStorage.getItem(CLAVE_MATRICES)!)
    expect(guardado.accesibilidad['p-3']).toMatchObject({ estado: 'no_cumple', mejora: 'Subir contraste' })
    expect(screen.getByText('1 de 17')).toBeInTheDocument()
  })

  it('registra un paso del recorrido cognitivo y cuenta los problemas', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Recorrido cognitivo' }))
    await user.click(screen.getByRole('button', { name: 'Agregar paso' }))
    expect(screen.getByText('Escribe la tarea (entre 3 y 150 caracteres).')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Tarea'), 'Iniciar sesión')
    await user.type(screen.getByLabelText('Paso de la tarea'), 'Pulsar el botón Ingresar')
    await user.selectOptions(screen.getByLabelText(/^P2\./), 'no')
    await user.click(screen.getByRole('button', { name: 'Agregar paso' }))
    expect(screen.getByText('1 paso evaluados · 1 con problemas')).toBeInTheDocument()
  })

  it('no permite generar la propuesta sin nada evaluado', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Propuesta de interfaz' }))
    expect(screen.getByRole('button', { name: 'Generar propuesta con IA' })).toBeDisabled()
  })

  const RESPUESTA = {
    origen: 'gemini',
    resumen: 'Se simplifica el acceso y se aclaran los errores.',
    cambios: [{ problema: 'Error confuso', cambio: 'Explicar la causa', principio: 'Nielsen H9' }],
    prototipo: { titulo: 'Inicio de sesión mejorado', html: '<main><h1>Entrar</h1></main>' },
  }

  function simularApi(respuesta: unknown = RESPUESTA) {
    return vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, status: 200, json: async () => respuesta } as unknown as Response)
  }

  it('genera la propuesta, la rotula como sugerida y muestra el prototipo aislado', async () => {
    guardarEstado(conDatos())
    const fetchSpy = simularApi()
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Propuesta de interfaz' }))
    await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))

    expect(await screen.findByText(RESPUESTA.resumen)).toBeInTheDocument()
    expect(String(fetchSpy.mock.calls[0][0])).toMatch(/\/ai\/propuesta-interfaz$/)
    const cuerpo = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)
    expect(cuerpo.sistema.nombre).toBe('Autosolución Mecánica')
    expect(cuerpo.criterios).toHaveLength(2)

    expect(screen.getByText('Sugerido por IA')).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /Error confuso/ })).toHaveTextContent('Nielsen H9')
    const marco = screen.getByTitle(/Prototipo propuesto/)
    expect(marco.tagName).toBe('IFRAME')
    expect(marco).toHaveAttribute('sandbox', '')
    expect(marco.getAttribute('srcdoc')).toContain('Content-Security-Policy')
    expect(marco.getAttribute('srcdoc')).toContain('<main><h1>Entrar</h1></main>')
  })

  it('cambia el tamaño de la vista previa y descarga el prototipo', async () => {
    guardarEstado(conDatos())
    simularApi()
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Propuesta de interfaz' }))
    await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
    await screen.findByText(RESPUESTA.resumen)

    await user.click(screen.getByRole('button', { name: 'Móvil (375 px)' }))
    expect(screen.getByTitle(/Prototipo propuesto/).parentElement).toHaveClass('prototipo__marco--movil')

    await user.click(screen.getByRole('button', { name: 'Descargar prototipo (.html)' }))
    const [nombre, contenido, tipo] = vi.mocked(descargarArchivo).mock.calls[0]
    expect(nombre).toMatch(/^prototipo-autosolucion-mecanica-\d{4}-\d{2}-\d{2}\.html$/)
    expect(contenido).toContain('<!doctype html>')
    expect(tipo).toContain('text/html')
  })

  it('permite descartar la propuesta', async () => {
    guardarEstado(conDatos())
    simularApi()
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Propuesta de interfaz' }))
    await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
    await screen.findByText(RESPUESTA.resumen)
    await user.click(screen.getByRole('button', { name: 'Descartar propuesta' }))
    expect(screen.queryByText(RESPUESTA.resumen)).not.toBeInTheDocument()
  })

  it('muestra el error y permite reintentar', async () => {
    guardarEstado(conDatos())
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('sin red'))
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Propuesta de interfaz' }))
    await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con el asistente')
    fetchSpy.mockResolvedValue({ ok: true, status: 200, json: async () => RESPUESTA } as unknown as Response)
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText(RESPUESTA.resumen)).toBeInTheDocument()
  })

  it('no mezcla las observaciones de demostración con la evaluación', async () => {
    guardarEstado({ ...estadoInicialMatrices(), heuristica: [hallazgo()] })
    const fetchSpy = simularApi()
    const demo = { ...estadoDemo('obs')!, sesion: { ...estadoDemo('obs')!.sesion, demo: true } }
    const user = await abrir(demo)
    await user.click(screen.getByRole('button', { name: 'Propuesta de interfaz' }))
    expect(screen.getByRole('note')).toHaveTextContent('no se incluyen')
    await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
    await screen.findByText(RESPUESTA.resumen)
    const cuerpo = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)
    expect(cuerpo.tareas).toEqual([])
  })

  it('descarga el informe en Markdown con las matrices', async () => {
    guardarEstado(conDatos())
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Descargar informe (.md)' }))
    const [nombre, contenido] = vi.mocked(descargarArchivo).mock.calls[0]
    expect(nombre).toMatch(/^evaluacion-autosolucion-mecanica-\d{4}-\d{2}-\d{2}\.md$/)
    expect(contenido).toContain('## 1. Matriz de evaluación heurística (Nielsen)')
  })

  it('borra las matrices tras confirmar', async () => {
    guardarEstado(conDatos())
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Borrar matrices' }))
    expect(screen.getByText('Aún no hay problemas registrados.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre del sistema')).toHaveValue('')
  })
})
