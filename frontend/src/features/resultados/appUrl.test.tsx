import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AppUrl from '../../AppUrl'
import { SesionProvider } from '../../state/SesionContext'
import { estadoVacio } from '../../state/sesion'
import type { ResultadoAnalisis } from '../../types/pagina'
import { descargarArchivo, generarPdf } from '../export/descargas'
import { CLAVE_MATRICES } from '../matrices/estado'
import type { EstadoMatrices } from '../matrices/estado'

vi.mock('../export/descargas', () => ({ descargarArchivo: vi.fn(), generarPdf: vi.fn().mockResolvedValue(undefined) }))

const ANALISIS: ResultadoAnalisis = {
  url: 'https://sitio.com/login',
  tipoPagina: 'login',
  instantanea: {
    url: 'https://sitio.com/login',
    tipoPagina: 'login',
    titulo: 'Acceso al taller',
    encabezados: ['Iniciar sesión'],
    campos: [{ tipo: 'email', nombre: 'correo', etiqueta: 'Correo' }],
    botones: ['Entrar'],
    enlaces: [],
    menu: [],
    tablas: [],
  },
  hallazgos: [
    { clave: 'sin-recuperacion', heuristica: 3, severidad: 3, titulo: 'No existe recuperación de contraseña', descripcion: 'No hay forma de recuperarla', evidencia: 'Enlaces encontrados: 0.', esfuerzo: 'Bajo', mejora: 'Agregar «¿Olvidaste tu contraseña?»' },
    { clave: 'sin-lang', heuristica: 4, severidad: 2, titulo: 'Idioma no declarado', descripcion: 'El elemento html no declara el idioma', evidencia: 'Sin atributo lang.', esfuerzo: 'Bajo', mejora: 'Declarar html lang="es"' },
  ],
  criterios: [{ codigo: '3.1.1', nombre: 'Idioma', nivel: 'A', estado: 'no_cumple', nota: 'Sin idioma', mejora: 'Declarar lang' }],
  gestalt: [],
  tareasSugeridas: [],
  advertencias: [],
  medido: false,
  estadisticas: { campos: 2, imagenes: 0, enlaces: 0, botones: 1, encabezados: 1, formularios: 1 },
}

const PROPUESTA = {
  origen: 'mock',
  resumen: 'Resumen de la propuesta automática',
  cambios: [{ problema: 'Sin recuperación', cambio: 'Agregar el enlace', principio: 'Nielsen H3' }],
  prototipo: { titulo: 'Acceso mejorado', html: '<main><h1>Entrar</h1></main>' },
}

const BACKLOG = {
  origen: 'gemini',
  historias: [
    { codigo: 'H-01', historiaUsuario: 'Como cliente, quiero recuperar mi clave, para no perder el acceso.', criteriosAceptacion: ['Hay un enlace visible'], tareasTecnicas: ['Agregar la ruta'], prioridad: 'alta' },
    { codigo: 'H-02', historiaUsuario: 'Como lector de pantalla, quiero que se anuncie el idioma, para escuchar bien el texto.', criteriosAceptacion: ['El html declara lang'], tareasTecnicas: ['Añadir lang="es"'], prioridad: 'media' },
  ],
}

const respuesta = (cuerpo: unknown, estado = 200) =>
  ({ ok: estado < 400, status: estado, json: () => Promise.resolve(cuerpo) }) as unknown as Response

describe('aplicación de una sola URL', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(descargarArchivo).mockClear()
    vi.mocked(generarPdf).mockClear()
  })
  afterEach(() => vi.restoreAllMocks())

  function abrir() {
    const user = userEvent.setup()
    render(
      <SesionProvider inicial={estadoVacio()} persistir={false}>
        <AppUrl />
      </SesionProvider>,
    )
    return user
  }

  const guardado = () => JSON.parse(localStorage.getItem(CLAVE_MATRICES)!) as EstadoMatrices

  async function analizar(user: ReturnType<typeof userEvent.setup>, url = 'https://sitio.com/login') {
    await user.type(screen.getByLabelText('Dirección de la página a evaluar'), url)
    await user.click(screen.getByRole('button', { name: 'Analizar página' }))
  }

  const todoBien = () =>
    vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(respuesta(ANALISIS))
      .mockResolvedValueOnce(respuesta(PROPUESTA))
      .mockResolvedValueOnce(respuesta(BACKLOG))

  it('solo pide la dirección: no hay asistente de configuración ni formularios de observaciones', () => {
    abrir()
    expect(screen.getByLabelText('Dirección de la página a evaluar')).toBeInTheDocument()
    expect(screen.queryByLabelText('Nombre del proyecto')).not.toBeInTheDocument()
    expect(screen.queryByText('Nueva observación')).not.toBeInTheDocument()
    expect(screen.queryByText('Guion de tareas')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /Resultados:/ })).not.toBeInTheDocument()
  })

  it('con la dirección analiza, genera la propuesta y las historias, y muestra los resultados', async () => {
    const fetchSpy = todoBien()
    const user = abrir()
    await analizar(user)

    expect(await screen.findByRole('heading', { name: 'Problemas encontrados (2)' })).toBeInTheDocument()
    expect(fetchSpy.mock.calls.map((c) => String(c[0]).replace(/^.*:3000/, ''))).toEqual([
      '/pagina/analizar',
      '/ai/propuesta-interfaz',
      '/ai/backlog-hallazgos',
    ])
    const pedidoBacklog = JSON.parse((fetchSpy.mock.calls[2][1] as RequestInit).body as string)
    expect(pedidoBacklog.hallazgos.map((h: { codigo: string }) => h.codigo)).toEqual(['H-01', 'H-02'])
    expect(pedidoBacklog.hallazgos[0]).toMatchObject({ severidad: 3, pantalla: '/login' })

    expect(screen.getByRole('heading', { name: /Resultados: sitio.com/ })).toBeInTheDocument()
    const kpis = screen.getByRole('heading', { name: /Resultados/ }).closest('section')!
    expect(within(kpis).getByText('Graves (3 o más)').nextElementSibling).toHaveTextContent('1')
    expect(within(kpis).getByText('Historias en el backlog').nextElementSibling).toHaveTextContent('2')

    const e = guardado()
    expect(e.heuristica).toHaveLength(2)
    expect(e.propuestas?.['/login']).toBeDefined()
    expect(e.backlog).toHaveLength(2)
  })

  it('la tabla de problemas va del más grave al menos grave, con evidencia y mejora', async () => {
    todoBien()
    const user = abrir()
    await analizar(user)
    const tabla = (await screen.findByRole('table', { name: /Problemas de usabilidad/ })) as HTMLElement
    const filas = within(tabla).getAllByRole('row').slice(1)
    expect(filas[0]).toHaveTextContent('H-01')
    expect(filas[0]).toHaveTextContent('Enlaces encontrados: 0.')
    expect(filas[0]).toHaveTextContent('Agregar «¿Olvidaste tu contraseña?»')
    expect(filas[1]).toHaveTextContent('H-02')
  })

  it('la accesibilidad muestra los 17 criterios y cuál no se cumple', async () => {
    todoBien()
    const user = abrir()
    await analizar(user)
    await screen.findByRole('heading', { name: /Problemas encontrados/ })
    await user.click(screen.getByRole('button', { name: 'Accesibilidad' }))
    const tabla = screen.getByRole('table', { name: /Criterios de accesibilidad/ })
    expect(within(tabla).getAllByRole('row')).toHaveLength(18)
    expect(within(tabla).getByRole('row', { name: /3\.1\.1/ })).toHaveTextContent('No cumple')
  })

  it('el backlog se acepta o descarta historia por historia', async () => {
    todoBien()
    const user = abrir()
    await analizar(user)
    await screen.findByRole('heading', { name: /Problemas encontrados/ })
    await user.click(screen.getByRole('button', { name: 'Backlog' }))
    expect(screen.getByText(/Como cliente, quiero recuperar mi clave/)).toBeInTheDocument()
    expect(screen.getAllByText('Sugerido por IA', { exact: false }).length).toBeGreaterThan(0)

    await user.click(screen.getByRole('button', { name: 'Aceptar H-01' }))
    await user.click(screen.getByRole('button', { name: 'Descartar H-02' }))
    expect(guardado().backlog!.map((i) => i.decision)).toEqual(['aceptada', 'descartada'])
    expect(screen.getByRole('button', { name: 'Aceptar H-01' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Volver a pendiente H-02' }))
    expect(guardado().backlog![1].decision).toBe('pendiente')
  })

  it('exporta el informe y el backlog en Markdown sin las historias descartadas, y el PDF', async () => {
    todoBien()
    const user = abrir()
    await analizar(user)
    await screen.findByRole('heading', { name: /Problemas encontrados/ })
    await user.click(screen.getByRole('button', { name: 'Backlog' }))
    await user.click(screen.getByRole('button', { name: 'Descartar H-02' }))
    await user.click(screen.getByRole('button', { name: 'Exportar' }))

    await user.click(screen.getByRole('button', { name: 'Descargar backlog (.md)' }))
    const [nombre, contenido] = vi.mocked(descargarArchivo).mock.calls[0]
    expect(nombre).toMatch(/^backlog-sitio-com-\d{4}-\d{2}-\d{2}\.md$/)
    expect(contenido).toContain('- [ ] **H-01 · Prioridad Alta**')
    expect(contenido).toContain('    - [ ] Hay un enlace visible')
    expect(contenido).not.toContain('H-02')

    await user.click(screen.getByRole('button', { name: 'Descargar informe (.md)' }))
    const informe = vi.mocked(descargarArchivo).mock.calls[1][1]
    expect(informe).toContain('## 1. Matriz de evaluación heurística (Nielsen)')
    expect(informe).toContain('## 5. Backlog de historias de usuario')
    expect(informe).not.toContain('lector de pantalla, quiero')

    await user.click(screen.getByRole('button', { name: 'Descargar informe (PDF)' }))
    expect(generarPdf).toHaveBeenCalledTimes(1)
    expect(vi.mocked(generarPdf).mock.calls[0][1]).toMatch(/^informe-sitio-com-.*\.pdf$/)
    expect(await screen.findByText('PDF generado.')).toBeInTheDocument()
  })

  it('si falla el PDF lo dice y ofrece el Markdown', async () => {
    todoBien()
    vi.mocked(generarPdf).mockRejectedValueOnce(new Error('x'))
    const user = abrir()
    await analizar(user)
    await screen.findByRole('heading', { name: /Problemas encontrados/ })
    await user.click(screen.getByRole('button', { name: 'Exportar' }))
    await user.click(screen.getByRole('button', { name: 'Descargar informe (PDF)' }))
    expect(await screen.findByText(/No se pudo generar el PDF/)).toBeInTheDocument()
  })

  it('si falla la propuesta, igual muestra los resultados y la puede pedir después', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(respuesta(ANALISIS))
      .mockRejectedValueOnce(new Error('sin red'))
      .mockResolvedValueOnce(respuesta(BACKLOG))
    const user = abrir()
    await analizar(user)
    expect(await screen.findByRole('heading', { name: 'Problemas encontrados (2)' })).toBeInTheDocument()
    expect(guardado().propuestas).toBeUndefined()
    expect(guardado().backlog).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: 'Propuesta de interfaz' }))
    expect(screen.getByRole('button', { name: 'Generar propuesta con IA' })).toBeEnabled()
  })

  it('si falla el backlog, se puede generar desde su pestaña', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(respuesta(ANALISIS))
      .mockResolvedValueOnce(respuesta(PROPUESTA))
      .mockRejectedValueOnce(new Error('sin red'))
      .mockResolvedValueOnce(respuesta(BACKLOG))
    const user = abrir()
    await analizar(user)
    await screen.findByRole('heading', { name: /Problemas encontrados/ })
    expect(guardado().backlog).toBeUndefined()
    await user.click(screen.getByRole('button', { name: 'Backlog' }))
    await user.click(screen.getByRole('button', { name: 'Generar historias de usuario' }))
    expect(await screen.findByText(/Como cliente, quiero recuperar mi clave/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Regenerar historias' })).toBeInTheDocument()
  })

  it('al regenerar el backlog se conservan las decisiones ya tomadas', async () => {
    todoBien().mockResolvedValueOnce(respuesta(BACKLOG))
    const user = abrir()
    await analizar(user)
    await screen.findByRole('heading', { name: /Problemas encontrados/ })
    await user.click(screen.getByRole('button', { name: 'Backlog' }))
    await user.click(screen.getByRole('button', { name: 'Aceptar H-01' }))
    await user.click(screen.getByRole('button', { name: 'Regenerar historias' }))
    await screen.findByRole('button', { name: 'Regenerar historias' })
    expect(guardado().backlog![0].decision).toBe('aceptada')
  })

  it('pide la dirección antes de llamar al backend', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const user = abrir()
    await user.click(screen.getByRole('button', { name: 'Analizar página' }))
    expect(screen.getByText('Escribe la dirección de la página.')).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('muestra el mensaje del backend y no guarda nada si la dirección no sirve', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      respuesta({ message: 'Por seguridad no se analizan direcciones locales o de red privada.', campos: { url: 'Dirección no permitida.' } }, 400),
    )
    const user = abrir()
    await analizar(user, 'http://10.0.0.5')
    expect(await screen.findByText('Por seguridad no se analizan direcciones locales o de red privada.')).toBeInTheDocument()
    expect(screen.getByText('Dirección no permitida.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /Problemas encontrados/ })).not.toBeInTheDocument()
  })

  it('con Enter también analiza y envía las opciones elegidas', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta({ ...ANALISIS, hallazgos: [], criterios: [] }))
    const user = abrir()
    await user.click(screen.getByText('Más opciones'))
    await user.click(screen.getByRole('checkbox', { name: /Renderizar con navegador/ }))
    await user.click(screen.getByRole('checkbox', { name: /Permitir dirección local/ }))
    await user.type(screen.getByLabelText('Dirección de la página a evaluar'), 'http://localhost:5173{Enter}')
    await screen.findByRole('heading', { name: 'Problemas encontrados (0)' })
    expect(JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)).toEqual({
      url: 'http://localhost:5173',
      permitirLocal: true,
      renderizar: true,
    })
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('los resultados se conservan al volver a abrir y se pueden borrar para empezar de nuevo', async () => {
    todoBien()
    const user = abrir()
    await analizar(user)
    await screen.findByRole('heading', { name: /Problemas encontrados/ })

    const otra = userEvent.setup()
    render(
      <SesionProvider inicial={estadoVacio()} persistir={false}>
        <AppUrl />
      </SesionProvider>,
    )
    expect((await screen.findAllByRole('heading', { name: 'Problemas encontrados (2)' })).length).toBeGreaterThan(0)

    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await otra.click(screen.getAllByRole('button', { name: 'Empezar de nuevo' })[0])
    expect(screen.queryAllByRole('heading', { name: /Problemas encontrados/ }).length).toBeLessThan(2)
  })

  it('el ejemplo de AutoSolución muestra sus resultados sin llamar a ningún servicio', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const user = abrir()
    await user.click(screen.getByText(/Más formas de analizar/))
    await user.click(screen.getByRole('button', { name: 'Cargar ejemplo de AutoSolución' }))
    expect(await screen.findByRole('heading', { name: 'Problemas encontrados (5)' })).toBeInTheDocument()
    expect(screen.getAllByText(/Ejemplo cargado/).length).toBeGreaterThan(0)
    expect(fetchSpy).not.toHaveBeenCalled()
    // No hay plan de pruebas al que sumar tareas.
    expect(screen.queryByRole('button', { name: /tareas al plan/ })).not.toBeInTheDocument()
  })

  it('la trazabilidad y la propuesta están dentro de los resultados', async () => {
    todoBien()
    const user = abrir()
    await analizar(user)
    await screen.findByRole('heading', { name: /Problemas encontrados/ })
    await user.click(screen.getByRole('button', { name: 'Trazabilidad' }))
    expect(screen.getByRole('heading', { name: 'Matriz de trazabilidad' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Propuesta de interfaz' }))
    expect(screen.getByText('Resumen de la propuesta automática')).toBeInTheDocument()
  })
})
