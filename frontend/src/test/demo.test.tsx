import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { ReportePDF } from '../features/export/ReportePDF'
import { generarMarkdown } from '../features/export/markdown'
import { SesionProvider } from '../state/SesionContext'
import { CLAVE_ALMACENAMIENTO, cargarGuardado, estadoDemo, estadoVacio, reducer } from '../state/sesion'
import type { Estado } from '../state/sesion'

const AVISO = 'Datos de demostración.'

function montar(estado: Estado) {
  return render(
    <SesionProvider inicial={estado} persistir={false}>
      <App />
    </SesionProvider>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('datos de demostración: estado', () => {
  it('"Cargar ejemplo" marca la sesión como demostración', () => {
    expect(reducer(estadoVacio(), { tipo: 'CARGAR_EJEMPLO' }).sesion.demo).toBe(true)
  })

  it('reiniciar devuelve una sesión sin la marca', () => {
    const demo = reducer(estadoVacio(), { tipo: 'CARGAR_EJEMPLO' })
    expect(reducer(demo, { tipo: 'REINICIAR' }).sesion.demo).toBeUndefined()
  })

  it('una sesión vacía no es de demostración', () => {
    expect(estadoVacio().sesion.demo).toBeUndefined()
  })

  it('seguir registrando observaciones no quita la marca', () => {
    const demo = reducer(estadoVacio(), { tipo: 'CARGAR_EJEMPLO' })
    const nueva = { ...demo.sesion.observaciones[0], id: 'real-1' }
    expect(reducer(demo, { tipo: 'AGREGAR_OBSERVACION', observacion: nueva }).sesion.demo).toBe(true)
  })

  it('reconoce como demostración una sesión guardada antes de existir la marca', () => {
    const sinMarca = estadoDemo('obs')!
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(sinMarca))
    expect(cargarGuardado()?.sesion.demo).toBe(true)
  })

  it('no marca como demostración una sesión guardada con datos propios', () => {
    const propia = estadoDemo('obs')!
    propia.sesion.observaciones = propia.sesion.observaciones.map((o, i) => ({ ...o, id: `real-${i}` }))
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(propia))
    expect(cargarGuardado()?.sesion.demo).toBeUndefined()
  })
})

describe('datos de demostración: interfaz', () => {
  it('no muestra el aviso con una sesión real', () => {
    montar(estadoVacio())
    expect(screen.queryByText(AVISO)).not.toBeInTheDocument()
  })

  it('muestra el aviso después de pulsar "Cargar ejemplo"', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Cargar ejemplo' }))
    expect(screen.getByRole('note')).toHaveTextContent(AVISO)
  })

  it('"Empezar con datos reales" borra el ejemplo tras confirmar', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Cargar ejemplo' }))
    await user.click(screen.getByRole('button', { name: 'Empezar con datos reales' }))
    expect(screen.queryByText(AVISO)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Datos del proyecto' })).toBeInTheDocument()
  })

  it('conserva el ejemplo si se cancela la confirmación', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Cargar ejemplo' }))
    await user.click(screen.getByRole('button', { name: 'Empezar con datos reales' }))
    expect(screen.getByRole('note')).toHaveTextContent(AVISO)
  })

  it('el aviso no aparece en los módulos de SCRUM y de evaluación', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Cargar ejemplo' }))
    await user.click(screen.getByRole('button', { name: 'Planificación SCRUM' }))
    expect(screen.queryByText(AVISO)).not.toBeInTheDocument()
  })

  it('la exportación avisa que son datos de demostración', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Cargar ejemplo' }))
    await user.click(screen.getByRole('button', { name: 'Exportar Sprint Backlog' }))
    expect(screen.getByRole('dialog')).toHaveTextContent('Datos de demostración:')
  })
})

describe('datos de demostración: exportaciones', () => {
  const AHORA = new Date(2026, 10, 30, 10, 0)

  it('el Markdown lo indica solo cuando la sesión es de demostración', () => {
    const demo = estadoDemo('refinadas')!.sesion
    expect(generarMarkdown(demo, AHORA)).not.toContain('Datos de demostración')
    expect(generarMarkdown({ ...demo, demo: true }, AHORA)).toContain(
      '> **Datos de demostración:** este informe se generó con datos de ejemplo, no con resultados reales.',
    )
  })

  it('el PDF lo indica solo cuando la sesión es de demostración', () => {
    const demo = estadoDemo('refinadas')!.sesion
    const { rerender } = render(<ReportePDF sesion={demo} ahora={AHORA} />)
    expect(screen.queryByText(/Datos de demostración:/)).not.toBeInTheDocument()
    rerender(<ReportePDF sesion={{ ...demo, demo: true }} ahora={AHORA} />)
    expect(screen.getByRole('note')).toHaveTextContent('Datos de demostración:')
  })
})
