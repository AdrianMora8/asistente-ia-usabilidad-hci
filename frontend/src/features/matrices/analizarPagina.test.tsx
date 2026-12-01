import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { SesionProvider } from '../../state/SesionContext'
import { estadoVacio } from '../../state/sesion'
import type { ResultadoAnalisis } from '../../types/pagina'
import { aplicarAnalisis, nombrePantalla } from './analisis'
import { crearEjemploAutoSolucion } from './ejemploAutoSolucion'
import { CLAVE_MATRICES, estadoInicialMatrices } from './estado'
import type { EstadoMatrices } from './estado'

vi.mock('../export/descargas', () => ({ descargarArchivo: vi.fn(), generarPdf: vi.fn() }))

const FECHA = '2026-12-01T10:00:00.000Z'

function resultado(url: string, titulo: string, parcial: Partial<ResultadoAnalisis> = {}): ResultadoAnalisis {
  return {
    url,
    tipoPagina: 'generica',
    instantanea: {
      url,
      tipoPagina: 'generica',
      titulo,
      encabezados: [titulo],
      campos: [],
      botones: [`Nuevo ${titulo}`],
      enlaces: [],
      menu: ['Clientes', 'Pagos'],
      tablas: [{ columnas: ['Nombre', 'Correo'] }],
    },
    hallazgos: [
      {
        clave: 'sin-etiquetas',
        heuristica: 6,
        severidad: 3,
        titulo: 'Campos sin etiqueta',
        descripcion: '2 de 3 campos no tienen etiqueta',
        evidencia: 'Campos sin nombre: buscar',
        esfuerzo: 'Bajo',
        mejora: 'Asociar un label a cada campo',
      },
      {
        clave: 'sin-lang',
        heuristica: 4,
        severidad: 2,
        titulo: 'Idioma no declarado',
        descripcion: 'El elemento html no declara el idioma',
        evidencia: 'Sin atributo lang.',
        esfuerzo: 'Bajo',
        mejora: 'Declarar html lang="es"',
      },
    ],
    criterios: [
      { codigo: '3.1.1', nombre: 'Idioma de la página', nivel: 'A', estado: 'no_cumple', nota: 'Sin idioma', mejora: 'Declarar html lang="es"' },
      { codigo: '1.1.1', nombre: 'Contenido no textual', nivel: 'A', estado: 'cumple', nota: 'Sin imágenes' },
    ],
    gestalt: [],
    tareasSugeridas: [
      { descripcion: 'Encontrar la acción principal', criterioExito: 'Señala la acción principal en menos de 10 s.' },
      { descripcion: 'Volver o salir de la pantalla', criterioExito: 'Sale sin perder información.' },
    ],
    advertencias: [],
    medido: false,
    estadisticas: { campos: 3, imagenes: 0, enlaces: 2, botones: 1, encabezados: 1, formularios: 1 },
    ...parcial,
  }
}

const CLIENTES = resultado('https://sitio.com/clientes', 'Clientes')
const PAGOS = resultado('https://sitio.com/pagos', 'Pagos')

function conDosPantallas(): EstadoMatrices {
  let e = estadoInicialMatrices()
  for (const r of [CLIENTES, PAGOS]) e = aplicarAnalisis(e, r, nombrePantalla(r), FECHA)
  return e
}

const respuesta = (cuerpo: unknown, estado = 200) =>
  ({ ok: estado < 400, status: estado, json: () => Promise.resolve(cuerpo) }) as unknown as Response

const PROPUESTA = (titulo = 'Pantalla mejorada') => ({
  origen: 'mock',
  resumen: `Resumen de ${titulo}`,
  cambios: [{ problema: 'Campos sin etiqueta', cambio: 'Agregar label', principio: 'Nielsen H6' }],
  prototipo: { titulo, html: '<main><h1>Hola</h1></main>' },
})

describe('Analizar página', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  async function abrir(matrices?: EstadoMatrices) {
    if (matrices) localStorage.setItem(CLAVE_MATRICES, JSON.stringify(matrices))
    const user = userEvent.setup()
    render(
      <SesionProvider inicial={estadoVacio()} persistir={false}>
        <App />
      </SesionProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Matrices y rediseño' }))
    await user.click(screen.getByRole('button', { name: 'Analizar página' }))
    return user
  }

  async function irA(user: ReturnType<typeof userEvent.setup>, pestana: string) {
    await user.click(screen.getByRole('button', { name: pestana }))
  }

  const guardado = () => JSON.parse(localStorage.getItem(CLAVE_MATRICES)!) as EstadoMatrices

  it('es la primera pestaña de las matrices y explica qué hace', async () => {
    await abrir()
    expect(screen.getByRole('heading', { name: 'Analizar una página' })).toBeInTheDocument()
    expect(screen.getByText('Aún no se analizó ninguna pantalla.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Desde una dirección (URL)' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('pide la dirección antes de llamar al backend', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Analizar esta página' }))
    expect(screen.getAllByText('Escribe la dirección de la página.').length).toBeGreaterThan(0)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('analiza una dirección, llena las matrices y ofrece las tareas sugeridas', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(CLIENTES))
    const user = await abrir()
    await user.type(screen.getByLabelText('Dirección de la página'), 'https://sitio.com/clientes')
    await user.click(screen.getByRole('button', { name: 'Analizar esta página' }))

    expect(await screen.findByRole('heading', { name: 'Análisis listo' })).toBeInTheDocument()
    expect(String(fetchSpy.mock.calls[0][0])).toMatch(/\/pagina\/analizar$/)
    expect(JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)).toEqual({
      url: 'https://sitio.com/clientes',
      renderizar: false,
      permitirLocal: false,
    })
    expect(screen.getByText(/se registraron/)).toHaveTextContent('2 hallazgos')

    // Quedó guardado en las matrices y en la lista de pantallas.
    const e = guardado()
    expect(e.heuristica).toHaveLength(2)
    expect(e.accesibilidad['c-1'].estado).toBe('no_cumple')
    expect(e.sistema.nombre).toBe('sitio.com')
    const fila = screen.getByRole('row', { name: /\/clientes/ })
    expect(fila).toHaveTextContent('Página')
    expect(fila).toHaveTextContent('Solo HTML')

    // Las tareas se suman al plan una sola vez.
    await user.click(screen.getByRole('button', { name: 'Agregar 2 tareas sugeridas al plan' }))
    expect(screen.getByText(/Tareas agregadas al plan/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Agregar 2 tareas sugeridas al plan' })).toBeDisabled()
  })

  it('manda el HTML pegado y su dirección de origen', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(CLIENTES))
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Pegar HTML' }))
    await user.click(screen.getByRole('button', { name: 'Analizar esta página' }))
    expect(screen.getAllByText('Pega el HTML de la página.').length).toBeGreaterThan(0)

    fireEvent.change(screen.getByLabelText('HTML de la página'), { target: { value: '<html><body><h1>Hola</h1></body></html>' } })
    await user.type(screen.getByLabelText('Dirección de origen (opcional)'), 'https://sitio.com/clientes')
    await user.click(screen.getByRole('button', { name: 'Analizar esta página' }))
    await screen.findByRole('heading', { name: 'Análisis listo' })
    expect(JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)).toEqual({
      html: '<html><body><h1>Hola</h1></body></html>',
      url: 'https://sitio.com/clientes',
    })
  })

  it('envía las casillas de renderizar y de dirección local', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta({ ...CLIENTES, medido: true }))
    const user = await abrir()
    await user.type(screen.getByLabelText('Dirección de la página'), 'http://localhost:5173/')
    await user.click(screen.getByRole('checkbox', { name: /Renderizar con navegador/ }))
    await user.click(screen.getByRole('checkbox', { name: /Permitir dirección local/ }))
    await user.click(screen.getByRole('button', { name: 'Analizar esta página' }))
    await screen.findByRole('heading', { name: 'Análisis listo' })
    expect(JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)).toMatchObject({ renderizar: true, permitirLocal: true })
    expect(screen.getByText(/Se midieron el contraste/)).toBeInTheDocument()
    expect(screen.getByRole('row', { name: /\/clientes/ })).toHaveTextContent('Contraste y controles')
  })

  it('muestra el mensaje del backend y marca el campo cuando la dirección no es válida', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      respuesta({ message: 'Por seguridad no se analizan direcciones locales o de red privada.', campos: { url: 'Dirección no permitida.' } }, 400),
    )
    const user = await abrir()
    await user.type(screen.getByLabelText('Dirección de la página'), 'http://10.0.0.5')
    await user.click(screen.getByRole('button', { name: 'Analizar esta página' }))
    expect(await screen.findByText('Por seguridad no se analizan direcciones locales o de red privada.')).toBeInTheDocument()
    expect(screen.getByText('Dirección no permitida.')).toBeInTheDocument()
    expect(screen.getByLabelText('Dirección de la página')).toHaveAttribute('aria-invalid', 'true')
    expect(guardado().heuristica ?? []).toHaveLength(0)
  })

  it('avisa cuando el backend no responde', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('sin red'))
    const user = await abrir()
    await user.type(screen.getByLabelText('Dirección de la página'), 'https://sitio.com')
    await user.click(screen.getByRole('button', { name: 'Analizar esta página' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con el asistente')
  })

  it('muestra las advertencias del análisis', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta({ ...CLIENTES, advertencias: ['La página parece construirse con JavaScript.'] }))
    const user = await abrir()
    await user.type(screen.getByLabelText('Dirección de la página'), 'https://sitio.com/clientes')
    await user.click(screen.getByRole('button', { name: 'Analizar esta página' }))
    expect(await screen.findByText('La página parece construirse con JavaScript.')).toBeInTheDocument()
  })

  it('con el navegador: abre la ventana, captura varias pantallas y la cierra', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(respuesta({ abierta: true, url: 'https://sitio.com/login', titulo: 'Entrar' }))
      .mockResolvedValueOnce(respuesta({ pantallas: [CLIENTES, PAGOS] }))
      .mockResolvedValueOnce(respuesta({ abierta: false }))
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Con inicio de sesión (navegador)' }))
    expect(screen.getByRole('button', { name: 'Capturar pantallas' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Abrir navegador' }))
    expect(screen.getAllByText('Escribe la dirección de la pantalla de entrada.').length).toBeGreaterThan(0)

    await user.type(screen.getByLabelText('Dirección de la página'), 'https://sitio.com/login')
    await user.click(screen.getByRole('button', { name: 'Abrir navegador' }))
    expect(await screen.findByText(/Ventana abierta en: https:\/\/sitio.com\/login/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Capturar pantallas' }))
    expect(await screen.findByRole('heading', { name: 'Análisis listo' })).toBeInTheDocument()
    expect(screen.getByText(/Se analizó 2 pantallas/)).toBeInTheDocument()

    const urls = fetchSpy.mock.calls.map((c) => String(c[0]).replace(/^.*localhost:3000/, ''))
    expect(urls).toEqual(['/pagina/navegador/abrir', '/pagina/navegador/capturar', '/pagina/navegador/cerrar'])
    expect(JSON.parse((fetchSpy.mock.calls[1][1] as RequestInit).body as string)).toEqual({ maxPantallas: 12, soloActual: false })
    expect(guardado().pantallas?.map((p) => p.nombre)).toEqual(['/clientes', '/pagos'])
    // La ventana se cierra sola al terminar.
    expect(screen.queryByRole('button', { name: 'Cerrar navegador' })).not.toBeInTheDocument()
  })

  it('en el navegador, «solo la pantalla abierta» no recorre el menú', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(respuesta({ abierta: true, url: 'https://sitio.com/clientes' }))
      .mockResolvedValueOnce(respuesta({ pantallas: [CLIENTES] }))
      .mockResolvedValueOnce(respuesta({ abierta: false }))
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Con inicio de sesión (navegador)' }))
    await user.click(screen.getByRole('checkbox', { name: /Solo la pantalla que tengo abierta/ }))
    expect(screen.queryByLabelText('Máximo de pantallas')).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Dirección de la página'), 'https://sitio.com/clientes')
    await user.click(screen.getByRole('button', { name: 'Abrir navegador' }))
    await user.click(await screen.findByRole('button', { name: 'Capturar pantallas' }).then(async (b) => { await waitFor(() => expect(b).toBeEnabled()); return b }))
    await screen.findByRole('heading', { name: 'Análisis listo' })
    expect(JSON.parse((fetchSpy.mock.calls[1][1] as RequestInit).body as string)).toEqual({ soloActual: true })
  })

  it('explica por qué falla el navegador fuera del equipo', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      respuesta({ message: 'Esta opción solo está disponible al usar la aplicación en el mismo equipo.' }, 403),
    )
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Con inicio de sesión (navegador)' }))
    await user.type(screen.getByLabelText('Dirección de la página'), 'https://sitio.com/login')
    await user.click(screen.getByRole('button', { name: 'Abrir navegador' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('mismo equipo')
  })

  it('quita una pantalla con sus hallazgos automáticos tras confirmar', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = await abrir(conDosPantallas())
    expect(screen.getAllByRole('row', { name: /Quitar/ })).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'Quitar /pagos' }))
    expect(guardado().pantallas?.map((p) => p.nombre)).toEqual(['/clientes'])
    expect(guardado().heuristica.every((h) => h.pantalla === '/clientes')).toBe(true)
  })

  it('carga el ejemplo de AutoSolución y lo quita', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Cargar ejemplo de AutoSolución' }))
    expect(screen.getByText(/Ejemplo cargado/)).toBeInTheDocument()
    expect(guardado().ejemplo).toBe(true)
    expect(guardado().heuristica).toHaveLength(5)

    await irA(user, 'Matriz heurística')
    expect(screen.getByRole('heading', { name: 'Problemas encontrados (5)' })).toBeInTheDocument()

    await irA(user, 'Analizar página')
    await user.click(screen.getByRole('button', { name: 'Quitar ejemplo' }))
    expect(guardado().heuristica).toHaveLength(0)
    expect(guardado().ejemplo).toBeUndefined()
  })

  it('pide confirmación antes de reemplazar matrices que ya tienen datos', async () => {
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = await abrir(conDosPantallas())
    await user.click(screen.getByRole('button', { name: 'Cargar ejemplo de AutoSolución' }))
    expect(confirmar).toHaveBeenCalled()
    expect(guardado().ejemplo).toBeUndefined()
    expect(guardado().pantallas).toHaveLength(2)
  })

  it('el botón del resumen lleva a la matriz heurística con lo analizado', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(CLIENTES))
    const user = await abrir()
    await user.type(screen.getByLabelText('Dirección de la página'), 'https://sitio.com/clientes')
    await user.click(screen.getByRole('button', { name: 'Analizar esta página' }))
    await user.click(await screen.findByRole('button', { name: 'Ver matriz heurística' }))
    expect(screen.getByRole('heading', { name: 'Problemas encontrados (2)' })).toBeInTheDocument()
  })

  describe('trazabilidad', () => {
    it('lista los hallazgos y guarda el estado y la referencia de cada mejora', async () => {
      const user = await abrir(conDosPantallas())
      await irA(user, 'Trazabilidad')
      expect(screen.getByRole('heading', { name: 'Matriz de trazabilidad' })).toBeInTheDocument()
      expect(screen.getAllByRole('row')).toHaveLength(5) // encabezado + 4 hallazgos

      await user.selectOptions(screen.getByLabelText('Estado de H-01'), 'corregido')
      await user.type(screen.getByLabelText('Referencia de H-01'), 'PR 12')
      const corregido = guardado().heuristica.find((h) => h.seguimiento === 'corregido')
      expect(corregido).toMatchObject({ referencia: 'PR 12' })
    })

    it('no deja marcar una mejora como validada sin pruebas de la versión final', async () => {
      const user = await abrir(conDosPantallas())
      await irA(user, 'Trazabilidad')
      expect(screen.getByText(/Aún no hay observaciones reales de la versión final/)).toBeInTheDocument()
      const opcion = within(screen.getByLabelText('Estado de H-01')).getByRole('option', { name: 'Validado' })
      expect(opcion).toBeDisabled()
    })

    it('filtra por estado', async () => {
      const user = await abrir(conDosPantallas())
      await irA(user, 'Trazabilidad')
      await user.selectOptions(screen.getByLabelText('Estado de H-01'), 'en_progreso')
      await user.selectOptions(screen.getByLabelText('Filtrar por estado'), 'en_progreso')
      expect(screen.getAllByRole('row')).toHaveLength(2)
      await user.selectOptions(screen.getByLabelText('Filtrar por estado'), 'validado')
      expect(screen.getAllByRole('row')).toHaveLength(1)
    })

    it('sin hallazgos explica cómo llenarla', async () => {
      const user = await abrir()
      await irA(user, 'Trazabilidad')
      expect(screen.getByText(/Aún no hay hallazgos/)).toBeInTheDocument()
    })
  })

  describe('propuesta por pantalla', () => {
    const abrirPropuesta = async (matrices: EstadoMatrices = conDosPantallas()) => {
      const user = await abrir(matrices)
      await irA(user, 'Propuesta de interfaz')
      return user
    }

    it('rellena sola cómo es hoy la pantalla con lo que midió el análisis', async () => {
      await abrirPropuesta()
      const descripcion = screen.getByLabelText('Cómo es hoy esa pantalla (opcional)') as HTMLTextAreaElement
      expect(descripcion.value).toContain('Menú: Clientes, Pagos.')
      expect(descripcion.value).toContain('Tabla con columnas Nombre, Correo.')
    })

    it('envía la estructura de la pantalla elegida y guarda una propuesta por pantalla', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(PROPUESTA('Clientes mejorados')))
      const user = await abrirPropuesta()
      await user.selectOptions(screen.getByLabelText('Pantalla a rediseñar'), '/pagos')
      await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
      expect(await screen.findByText('Resumen de Clientes mejorados')).toBeInTheDocument()

      const cuerpo = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)
      expect(cuerpo.pantalla).toBe('/pagos')
      expect(cuerpo.estructura.menu).toEqual(['Clientes', 'Pagos'])
      expect(cuerpo.estructura.tablas).toEqual([{ columnas: ['Nombre', 'Correo'] }])
      expect(cuerpo.hallazgos.every((h: { pantalla: string }) => h.pantalla === '/pagos')).toBe(true)
      expect(Object.keys(guardado().propuestas!)).toEqual(['/pagos'])

      // La otra pantalla no tiene propuesta todavía.
      await user.selectOptions(screen.getByLabelText('Pantalla a rediseñar'), '/clientes')
      expect(screen.queryByText('Resumen de Clientes mejorados')).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Generar propuesta con IA' })).toBeInTheDocument()
    })

    it('genera todas las pantallas una tras otra y avisa el resultado', async () => {
      const fetchSpy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(respuesta(PROPUESTA('Primera')))
        .mockResolvedValueOnce(respuesta(PROPUESTA('Segunda')))
      const user = await abrirPropuesta()
      await user.click(screen.getByRole('button', { name: 'Generar las 2 pantallas' }))
      expect(await screen.findByText(/Se generaron las 2 propuestas/)).toBeInTheDocument()
      expect(fetchSpy).toHaveBeenCalledTimes(2)
      const pantallas = fetchSpy.mock.calls.map((c) => JSON.parse((c[1] as RequestInit).body as string).pantalla)
      expect(new Set(pantallas)).toEqual(new Set(['/clientes', '/pagos']))
      expect(Object.keys(guardado().propuestas!).sort()).toEqual(['/clientes', '/pagos'])
      expect(screen.getByRole('button', { name: 'Regenerar las 2 pantallas' })).toBeInTheDocument()
    })

    it('si una pantalla falla, conserva las demás y dice cuál falló', async () => {
      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(respuesta(PROPUESTA('Primera')))
        .mockRejectedValueOnce(new Error('sin red'))
      const user = await abrirPropuesta()
      await user.click(screen.getByRole('button', { name: 'Generar las 2 pantallas' }))
      expect(await screen.findByText(/Se generaron 1 de 2 propuestas\. Fallaron: /)).toBeInTheDocument()
      expect(Object.keys(guardado().propuestas!)).toHaveLength(1)
    })

    it('si fallan todas, muestra el error con opción de reintentar', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('sin red'))
      const user = await abrirPropuesta()
      await user.click(screen.getByRole('button', { name: 'Generar las 2 pantallas' }))
      expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo generar ninguna propuesta')
      expect(screen.getByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
    })

    it('con una sola pantalla no ofrece generar todas ni activa la navegación', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(PROPUESTA()))
      const una = aplicarAnalisis(estadoInicialMatrices(), CLIENTES, '/clientes', FECHA)
      const user = await abrirPropuesta(una)
      expect(screen.queryByRole('button', { name: /Generar las/ })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
      await screen.findByText('Resumen de Pantalla mejorada')
      expect(screen.getByTitle(/Prototipo propuesto/)).toHaveAttribute('sandbox', '')
    })

    it('con varias pantallas la vista previa es navegable solo con el guion permitido', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(PROPUESTA()))
      const user = await abrirPropuesta()
      await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
      await screen.findByText('Resumen de Pantalla mejorada')
      const marco = screen.getByTitle(/Prototipo propuesto/)
      expect(marco).toHaveAttribute('sandbox', 'allow-scripts')
      expect(marco.getAttribute('srcdoc')).toContain("script-src 'sha256-")
      expect(marco.getAttribute('srcdoc')).toContain("default-src 'none'")
      expect(screen.getByText(/Al pulsar una opción de su menú/)).toBeInTheDocument()

      // El archivo que se descarga no lleva el guion.
      const { descargarArchivo } = await import('../export/descargas')
      await user.click(screen.getByRole('button', { name: 'Descargar prototipo (.html)' }))
      expect(vi.mocked(descargarArchivo).mock.calls.at(-1)![1]).not.toContain('<script')
    })

    function pulsarMenu(etiqueta: string) {
      const marco = screen.getByTitle(/Prototipo propuesto/) as HTMLIFrameElement
      act(() => {
        window.dispatchEvent(
          new MessageEvent('message', { data: { asistente: 'navegar', etiqueta }, source: marco.contentWindow }),
        )
      })
    }

    it('al pulsar una opción del menú cambia a esa pantalla y genera su propuesta si falta', async () => {
      const fetchSpy = vi
        .spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(respuesta(PROPUESTA('Primera')))
        .mockResolvedValueOnce(respuesta(PROPUESTA('Segunda')))
      const user = await abrirPropuesta()
      await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
      await screen.findByText('Resumen de Primera')
      const elegida = (screen.getByLabelText('Pantalla a rediseñar') as HTMLSelectElement).value
      const otra = elegida === '/clientes' ? 'Pagos' : 'Clientes'

      pulsarMenu(otra)
      expect(await screen.findByText('Resumen de Segunda')).toBeInTheDocument()
      expect(fetchSpy).toHaveBeenCalledTimes(2)
      expect((screen.getByLabelText('Pantalla a rediseñar') as HTMLSelectElement).value).not.toBe(elegida)

      // Volver a una pantalla que ya tiene propuesta no llama otra vez al backend.
      pulsarMenu(elegida === '/clientes' ? 'Clientes' : 'Pagos')
      expect(await screen.findByText('Resumen de Primera')).toBeInTheDocument()
      expect(fetchSpy).toHaveBeenCalledTimes(2)
    })

    it('avisa cuando la opción del menú no corresponde a una pantalla analizada', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(PROPUESTA()))
      const user = await abrirPropuesta()
      await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
      await screen.findByText('Resumen de Pantalla mejorada')
      pulsarMenu('Reportes')
      expect(await screen.findByText(/«Reportes» no corresponde a ninguna pantalla analizada/)).toBeInTheDocument()
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })

    it('ignora los mensajes que no vienen de la vista previa', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(PROPUESTA()))
      const user = await abrirPropuesta()
      await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
      await screen.findByText('Resumen de Pantalla mejorada')
      act(() => {
        window.dispatchEvent(new MessageEvent('message', { data: { asistente: 'navegar', etiqueta: 'Pagos' }, source: window }))
      })
      expect(fetchSpy).toHaveBeenCalledTimes(1)
      expect(screen.queryByText(/no corresponde a ninguna pantalla/)).not.toBeInTheDocument()
    })

    it('descarta solo la propuesta de la pantalla elegida', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(PROPUESTA()))
      const user = await abrirPropuesta()
      await user.click(screen.getByRole('button', { name: 'Generar las 2 pantallas' }))
      await screen.findByText(/Se generaron las 2 propuestas/)
      await user.click(screen.getByRole('button', { name: 'Descartar propuesta' }))
      expect(Object.keys(guardado().propuestas!)).toHaveLength(1)
    })

    it('el ejemplo de AutoSolución permite generar su propuesta', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta(PROPUESTA('Login mejorado')))
      const user = await abrirPropuesta(crearEjemploAutoSolucion(FECHA))
      await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
      expect(await screen.findByText('Resumen de Login mejorado')).toBeInTheDocument()
      const cuerpo = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)
      expect(cuerpo.pantalla).toBe('/login')
      expect(cuerpo.estructura.botones).toEqual(['Iniciar sesión', 'Instalar aplicación'])
      expect(cuerpo.hallazgos).toHaveLength(5)
    })
  })
})
