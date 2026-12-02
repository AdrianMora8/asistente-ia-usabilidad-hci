import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { descargarArchivo } from '../export/descargas'
import { Exportar } from './Exportar'
import { estadoInicialMatrices } from '../matrices/estado'
import type { EstadoMatrices } from '../matrices/estado'

vi.mock('../export/descargas', () => ({ descargarArchivo: vi.fn(), generarPdf: vi.fn() }))

const estado: EstadoMatrices = {
  ...estadoInicialMatrices(),
  sistema: { nombre: 'Mi sistema', url: 'https://sitio.com/login' },
  heuristica: [
    { id: 'a', heuristica: 3, pantalla: '/login', problema: 'No existe recuperación de contraseña', severidad: 3, evidencia: 'Enlaces: 0', mejora: 'Agregar el enlace' },
  ],
}

describe('vista previa de la exportación', () => {
  beforeEach(() => vi.mocked(descargarArchivo).mockClear())

  it('la página queda corta: el informe completo no se muestra hasta abrir la vista previa', async () => {
    const user = userEvent.setup()
    render(<Exportar estado={estado} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    // La copia que genera el PDF está fuera de la vista y oculta a lectores de pantalla.
    expect(screen.queryByRole('article', { name: 'Vista previa del informe en PDF' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ver vista previa' }))
    const ventana = screen.getByRole('dialog', { name: 'Vista previa' })
    expect(within(ventana).getByRole('article', { name: 'Vista previa del informe en PDF' })).toBeInTheDocument()
    expect(within(ventana).getByText('No existe recuperación de contraseña')).toBeInTheDocument()
  })

  it('permite ver el informe y el backlog en Markdown y descargar lo que se ve', async () => {
    const user = userEvent.setup()
    render(<Exportar estado={estado} />)
    await user.click(screen.getByRole('button', { name: 'Ver vista previa' }))
    const ventana = screen.getByRole('dialog', { name: 'Vista previa' })

    await user.click(within(ventana).getByRole('button', { name: 'Informe (Markdown)' }))
    expect(within(ventana).getByLabelText('Informe (Markdown)')).toHaveTextContent('No existe recuperación de contraseña')
    await user.click(within(ventana).getByRole('button', { name: 'Descargar informe (.md)' }))
    expect(vi.mocked(descargarArchivo).mock.calls[0][0]).toMatch(/^informe-mi-sistema-\d{4}-\d{2}-\d{2}\.md$/)

    await user.click(within(ventana).getByRole('button', { name: 'Backlog (Markdown)' }))
    await user.click(within(ventana).getByRole('button', { name: 'Descargar backlog (.md)' }))
    expect(vi.mocked(descargarArchivo).mock.calls[1][0]).toMatch(/^backlog-mi-sistema-/)
  })

  it('se cierra con el botón y con Escape', async () => {
    const user = userEvent.setup()
    render(<Exportar estado={estado} />)
    await user.click(screen.getByRole('button', { name: 'Ver vista previa' }))
    await user.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Cerrar' })[0])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ver vista previa' }))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
