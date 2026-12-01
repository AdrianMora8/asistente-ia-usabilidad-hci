import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { SesionProvider } from '../state/SesionContext'
import { estadoDemo, estadoVacio } from '../state/sesion'
import type { Estado } from '../state/sesion'

function montar(estado: Estado) {
  return render(
    <SesionProvider inicial={estado} persistir={false}>
      <App />
    </SesionProvider>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('accesibilidad: navegación', () => {
  it('ofrece un enlace para saltar al contenido principal', () => {
    montar(estadoVacio())
    const enlace = screen.getByRole('link', { name: 'Saltar al contenido' })
    expect(enlace).toHaveAttribute('href', '#contenido')
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenido')
  })

  it('lleva el foco al primer campo inválido al intentar avanzar', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    await waitFor(() => expect(screen.getByLabelText('Nombre del proyecto')).toHaveFocus())
  })

  it('lleva el foco al primer campo inválido al guardar una observación incompleta', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('obs')!)
    await user.click(screen.getByRole('button', { name: '+ Nueva observación' }))
    await user.click(screen.getByRole('button', { name: 'Guardar observación' }))
    await waitFor(() => expect(screen.getByLabelText('Participante')).toHaveFocus())
  })
})

describe('accesibilidad: diálogo de exportación', () => {
  async function abrirExportacion() {
    const user = userEvent.setup()
    montar(estadoDemo('refinadas')!)
    const disparador = screen.getByRole('button', { name: 'Exportar Sprint Backlog' })
    await user.click(disparador)
    return { user, disparador }
  }

  it('mueve el foco al diálogo al abrirlo y lo devuelve al cerrarlo', async () => {
    const { user, disparador } = await abrirExportacion()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cerrar' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(disparador).toHaveFocus()
  })

  it('mantiene el foco dentro del diálogo al tabular', async () => {
    const { user } = await abrirExportacion()
    const dialogo = screen.getByRole('dialog')
    for (let i = 0; i < 12; i++) {
      await user.tab()
      expect(dialogo).toContainElement(document.activeElement as HTMLElement)
    }
    for (let i = 0; i < 12; i++) {
      await user.tab({ shift: true })
      expect(dialogo).toContainElement(document.activeElement as HTMLElement)
    }
  })

  it('cambia de pestaña con las flechas y solo la activa entra en el orden de tabulación', async () => {
    const { user } = await abrirExportacion()
    const pdf = screen.getByRole('tab', { name: 'Vista PDF' })
    const md = screen.getByRole('tab', { name: 'Vista Markdown' })
    expect(pdf).toHaveAttribute('tabindex', '0')
    expect(md).toHaveAttribute('tabindex', '-1')

    pdf.focus()
    await user.keyboard('{ArrowRight}')
    expect(md).toHaveAttribute('aria-selected', 'true')
    expect(md).toHaveFocus()
    expect(screen.getByRole('tabpanel')).toHaveAttribute('aria-labelledby', 'pestana-markdown')

    await user.keyboard('{ArrowLeft}')
    expect(pdf).toHaveAttribute('aria-selected', 'true')
  })
})

describe('accesibilidad: anuncios de estado', () => {
  it('anuncia a los lectores de pantalla que la sugerencia está lista', () => {
    montar(estadoDemo('ia')!)
    expect(screen.getByText('Sugerencia de la IA lista para revisar.')).toBeInTheDocument()
  })
})
