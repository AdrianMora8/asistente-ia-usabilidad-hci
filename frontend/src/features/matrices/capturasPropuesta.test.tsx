import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PropuestaInterfaz } from './PropuestaInterfaz'
import { estadoInicialMatrices } from './estado'
import type { EstadoMatrices } from './estado'
import { SesionProvider } from '../../state/SesionContext'
import { estadoVacio } from '../../state/sesion'
import { proponerInterfaz } from '../../services/api'
import { reducirImagen } from '../../lib/capturas'

vi.mock('../../services/api', async (original) => ({
  ...(await original<typeof import('../../services/api')>()),
  proponerInterfaz: vi.fn(),
}))

vi.mock('../../lib/capturas', async (original) => ({
  ...(await original<typeof import('../../lib/capturas')>()),
  reducirImagen: vi.fn(async (f: File) => ({
    id: `id-${f.name}`,
    nombre: f.name,
    mime: 'image/jpeg' as const,
    datos: 'QUJD',
    vista: 'data:image/jpeg;base64,QUJD',
  })),
}))

const estado: EstadoMatrices = {
  ...estadoInicialMatrices(),
  heuristica: [
    { id: 'a', heuristica: 2, pantalla: '/vehiculos', problema: 'El ícono no se entiende', severidad: 2, evidencia: '', mejora: '' },
  ],
}

function montar() {
  render(
    <SesionProvider inicial={estadoVacio()} persistir={false}>
      <PropuestaInterfaz estado={estado} dispatch={() => undefined} />
    </SesionProvider>,
  )
}

const imagen = (nombre: string) => new File(['x'], nombre, { type: 'image/png' })

describe('capturas en la propuesta de interfaz', () => {
  beforeEach(() => {
    vi.mocked(proponerInterfaz).mockReset()
    vi.mocked(reducirImagen).mockClear()
  })

  it('muestra la captura adjunta y permite quitarla', async () => {
    const user = userEvent.setup()
    montar()
    await user.upload(screen.getByLabelText(/Capturas de la pantalla actual/), imagen('vehiculos.png'))
    expect(await screen.findByAltText('Captura 1 de /vehiculos')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Quitar la captura 1' }))
    expect(screen.queryByAltText('Captura 1 de /vehiculos')).not.toBeInTheDocument()
  })

  it('envía las capturas a la IA junto con la petición', async () => {
    const user = userEvent.setup()
    vi.mocked(proponerInterfaz).mockResolvedValue({
      origen: 'gemini',
      resumen: 'r',
      cambios: [],
      prototipo: { titulo: 't', html: '<p>x</p>' },
    })
    montar()
    await user.upload(screen.getByLabelText(/Capturas de la pantalla actual/), imagen('vehiculos.png'))
    await screen.findByAltText('Captura 1 de /vehiculos')
    await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))

    await waitFor(() => expect(proponerInterfaz).toHaveBeenCalledTimes(1))
    const peticion = vi.mocked(proponerInterfaz).mock.calls[0][0] as { capturas?: { mime: string; datos: string }[] }
    expect(peticion.capturas).toEqual([{ mime: 'image/jpeg', datos: 'QUJD' }])
  })

  it('sin capturas la petición no lleva el campo', async () => {
    const user = userEvent.setup()
    vi.mocked(proponerInterfaz).mockResolvedValue({
      origen: 'gemini',
      resumen: 'r',
      cambios: [],
      prototipo: { titulo: 't', html: '<p>x</p>' },
    })
    montar()
    await user.click(screen.getByRole('button', { name: 'Generar propuesta con IA' }))
    await waitFor(() => expect(proponerInterfaz).toHaveBeenCalledTimes(1))
    expect(vi.mocked(proponerInterfaz).mock.calls[0][0]).not.toHaveProperty('capturas')
  })

  it('avisa cuando el archivo no es una imagen y no lo adjunta', async () => {
    const user = userEvent.setup({ applyAccept: false })
    montar()
    await user.upload(
      screen.getByLabelText(/Capturas de la pantalla actual/),
      new File(['x'], 'informe.pdf', { type: 'application/pdf' }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('no es una imagen PNG, JPG o WebP')
    expect(reducirImagen).not.toHaveBeenCalled()
  })
})
