import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { SesionProvider } from '../../state/SesionContext'
import { estadoDemo, estadoVacio, sesionVacia } from '../../state/sesion'
import type { Estado } from '../../state/sesion'
import type { ResultadoAnalisis } from '../../types/pagina'
import { CLAVE_MATRICES } from './estado'
import type { EstadoMatrices } from './estado'
import { leerVistaInicial, proyectoDesdeAnalisis } from './flujoAutomatico'

vi.mock('../export/descargas', () => ({ descargarArchivo: vi.fn(), generarPdf: vi.fn() }))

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
    {
      clave: 'sin-recuperacion',
      heuristica: 3,
      severidad: 3,
      titulo: 'No existe recuperación de contraseña',
      descripcion: 'No hay forma de recuperarla',
      evidencia: 'Enlaces encontrados: 0.',
      esfuerzo: 'Bajo',
      mejora: 'Agregar «¿Olvidaste tu contraseña?»',
    },
  ],
  criterios: [{ codigo: '3.1.1', nombre: 'Idioma', nivel: 'A', estado: 'no_cumple', nota: 'Sin idioma', mejora: 'Declarar lang' }],
  gestalt: [],
  tareasSugeridas: [
    { descripcion: 'Iniciar sesión con credenciales válidas', criterioExito: 'Accede en menos de 30 s.' },
    { descripcion: 'Recuperar el acceso tras olvidar la contraseña', criterioExito: 'Lo encuentra en menos de 20 s.' },
  ],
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

const respuesta = (cuerpo: unknown, estado = 200) =>
  ({ ok: estado < 400, status: estado, json: () => Promise.resolve(cuerpo) }) as unknown as Response

describe('proyectoDesdeAnalisis', () => {
  const hoy = new Date(2026, 11, 1)

  it('deduce nombre, objetivo, alcance y fecha de un proyecto vacío', () => {
    const c = proyectoDesdeAnalisis(ANALISIS, sesionVacia().proyecto, hoy)
    expect(c.nombre).toBe('Acceso al taller')
    expect(c.objetivo).toContain('https://sitio.com/login')
    expect(c.alcance).toContain('/login')
    expect(c.fechaInicio).toBe('2026-12-01')
  })

  it('no pisa lo que la persona ya escribió', () => {
    const proyecto = { ...sesionVacia().proyecto, nombre: 'Mi proyecto', fechaInicio: '2026-01-05' }
    const c = proyectoDesdeAnalisis(ANALISIS, proyecto, hoy)
    expect(c.nombre).toBeUndefined()
    expect(c.fechaInicio).toBeUndefined()
    expect(c.objetivo).toBeDefined()
  })

  it('cumple los límites que exige el formulario del proyecto', () => {
    const largo = { ...ANALISIS, url: `https://sitio.com/${'a'.repeat(900)}`, instantanea: { ...ANALISIS.instantanea, titulo: 'T'.repeat(400) } }
    const c = proyectoDesdeAnalisis(largo, sesionVacia().proyecto, hoy)
    expect(c.nombre!.length).toBeLessThanOrEqual(80)
    expect(c.objetivo!.length).toBeLessThanOrEqual(300)
    expect(c.alcance!.length).toBeLessThanOrEqual(300)
    expect(c.nombre!.length).toBeGreaterThanOrEqual(3)
  })
})

describe('Analizar y preparar todo', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  function abrir(estado: Estado = estadoVacio()) {
    const user = userEvent.setup()
    render(
      <SesionProvider inicial={estado} persistir={false}>
        <App />
      </SesionProvider>,
    )
    return user
  }

  const guardado = () => JSON.parse(localStorage.getItem(CLAVE_MATRICES)!) as EstadoMatrices

  async function pegarYAnalizar(user: ReturnType<typeof userEvent.setup>, url = 'https://sitio.com/login') {
    await user.type(screen.getByLabelText('Dirección de la página a evaluar'), url)
    await user.click(screen.getByRole('button', { name: 'Analizar y preparar todo' }))
  }

  it('es lo primero que se ve al empezar y no obliga a llenar el formulario', () => {
    abrir()
    expect(screen.getByRole('heading', { name: 'Empieza con la dirección de una página' })).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre del proyecto')).toHaveValue('')
  })

  it('con solo la URL llena el proyecto y las tareas, y abre la propuesta ya generada', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(ANALISIS)).mockResolvedValueOnce(respuesta(PROPUESTA))
    const user = abrir()
    await pegarYAnalizar(user)

    expect(await screen.findByText('Resumen de la propuesta automática')).toBeInTheDocument()
    expect(String(fetchSpy.mock.calls[0][0])).toMatch(/\/pagina\/analizar$/)
    expect(String(fetchSpy.mock.calls[1][0])).toMatch(/\/ai\/propuesta-interfaz$/)
    const pedido = JSON.parse((fetchSpy.mock.calls[1][1] as RequestInit).body as string)
    expect(pedido.pantalla).toBe('/login')
    expect(pedido.estructura.botones).toEqual(['Entrar'])

    const e = guardado()
    expect(e.heuristica).toHaveLength(1)
    expect(e.sistema.url).toBe('https://sitio.com/login')
    expect(e.propuestas?.['/login']).toBeDefined()

    // El proyecto y las tareas quedaron llenos en el asistente.
    await user.click(screen.getByRole('button', { name: 'Asistente IA' }))
    expect(screen.getByLabelText('Nombre del proyecto')).toHaveValue('Acceso al taller')
    expect((screen.getByLabelText('Objetivo de la evaluación') as HTMLTextAreaElement).value).toContain('https://sitio.com/login')
  })

  it('la vista inicial se usa una sola vez', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(ANALISIS)).mockResolvedValueOnce(respuesta(PROPUESTA))
    const user = abrir()
    await pegarYAnalizar(user)
    await screen.findByText('Resumen de la propuesta automática')
    expect(leerVistaInicial()).toBeNull()
  })

  it('si la propuesta falla, igual guarda el análisis y abre la matriz heurística', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(ANALISIS)).mockRejectedValueOnce(new Error('sin red'))
    const user = abrir()
    await pegarYAnalizar(user)
    expect(await screen.findByRole('heading', { name: 'Problemas encontrados (1)' })).toBeInTheDocument()
    expect(guardado().propuestas).toBeUndefined()
  })

  it('no pide propuesta si no hay nada que mejorar', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta({ ...ANALISIS, hallazgos: [], criterios: [] }))
    const user = abrir()
    await pegarYAnalizar(user)
    expect(await screen.findByRole('heading', { name: 'Matriz de evaluación heurística (Nielsen)' })).toBeInTheDocument()
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('pide la dirección antes de llamar al backend', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const user = abrir()
    await user.click(screen.getByRole('button', { name: 'Analizar y preparar todo' }))
    expect(screen.getByText('Escribe la dirección de la página.')).toBeInTheDocument()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('muestra el mensaje del backend y no cambia de pantalla si la dirección no sirve', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      respuesta({ message: 'Por seguridad no se analizan direcciones locales o de red privada.', campos: { url: 'Dirección no permitida.' } }, 400),
    )
    const user = abrir()
    await pegarYAnalizar(user, 'http://10.0.0.5')
    expect(await screen.findByText('Por seguridad no se analizan direcciones locales o de red privada.')).toBeInTheDocument()
    expect(screen.getByText('Dirección no permitida.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Datos del proyecto' })).toBeInTheDocument()
    expect(localStorage.getItem(CLAVE_MATRICES)).toBeNull()
  })

  it('envía las opciones de renderizar y dirección local', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta({ ...ANALISIS, hallazgos: [], criterios: [] }))
    const user = abrir()
    await user.click(screen.getByText('Más opciones'))
    await user.click(screen.getByRole('checkbox', { name: /Renderizar con navegador/ }))
    await user.click(screen.getByRole('checkbox', { name: /Permitir dirección local/ }))
    await pegarYAnalizar(user, 'http://localhost:5173')
    await screen.findByRole('heading', { name: 'Matriz de evaluación heurística (Nielsen)' })
    expect(JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string)).toEqual({
      url: 'http://localhost:5173',
      permitirLocal: true,
      renderizar: true,
    })
  })

  it('con Enter también analiza', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(respuesta({ ...ANALISIS, hallazgos: [], criterios: [] }))
    const user = abrir()
    await user.type(screen.getByLabelText('Dirección de la página a evaluar'), 'https://sitio.com{Enter}')
    await screen.findByRole('heading', { name: 'Matriz de evaluación heurística (Nielsen)' })
    expect(fetchSpy).toHaveBeenCalled()
  })

  it('no toca los datos de ejemplo del asistente', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(respuesta(ANALISIS)).mockResolvedValueOnce(respuesta(PROPUESTA))
    const demo = { ...estadoDemo('obs')!, fase: 'configuracion' as const, paso: 1 as const }
    const user = abrir({ ...demo, sesion: { ...demo.sesion, demo: true } })
    const antes = (screen.getByLabelText('Nombre del proyecto') as HTMLInputElement).value
    await pegarYAnalizar(user)
    await screen.findByText('Resumen de la propuesta automática')
    await user.click(screen.getByRole('button', { name: 'Asistente IA' }))
    expect(screen.getByLabelText('Nombre del proyecto')).toHaveValue(antes)
  })
})
