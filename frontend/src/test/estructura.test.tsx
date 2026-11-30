import { render, screen, waitFor, within } from '@testing-library/react'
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

beforeEach(() => localStorage.clear())

describe('navegación de módulos', () => {
  it('marca el módulo actual y cambia de módulo', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    const nav = screen.getByRole('navigation', { name: 'Módulos de la aplicación' })
    const asistente = within(nav).getByRole('button', { name: 'Asistente IA' })
    expect(asistente).toHaveAttribute('aria-current', 'page')

    await user.click(within(nav).getByRole('button', { name: 'Planificación SCRUM' }))
    expect(within(nav).getByRole('button', { name: 'Planificación SCRUM' })).toHaveAttribute('aria-current', 'page')
    expect(asistente).not.toHaveAttribute('aria-current')
    expect(screen.getByRole('heading', { name: 'Planificación ágil SCRUM' })).toBeInTheDocument()
  })

  it('los iconos son decorativos y no entran en el nombre accesible', () => {
    montar(estadoVacio())
    const nav = screen.getByRole('navigation', { name: 'Módulos de la aplicación' })
    nav.querySelectorAll('svg').forEach((svg) => expect(svg).toHaveAttribute('aria-hidden', 'true'))
    expect(within(nav).getByRole('button', { name: 'Evaluación SUS' })).toBeInTheDocument()
  })

  it('las acciones del asistente solo aparecen en ese módulo', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    expect(screen.getByRole('button', { name: 'Cargar ejemplo' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Evaluación SUS' }))
    expect(screen.queryByRole('button', { name: 'Cargar ejemplo' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ayuda' })).toBeInTheDocument()
  })
})

describe('fases de la configuración y la ejecución', () => {
  it('no deja pasar a la ejecución con el plan incompleto y lo explica', () => {
    montar(estadoVacio())
    const fases = screen.getByRole('navigation', { name: 'Fase del proyecto' })
    const ejecucion = within(fases).getByRole('button', { name: /Ejecución/ })
    expect(ejecucion).toBeDisabled()
    expect(ejecucion).toHaveAccessibleDescription(/Completa la configuración/)
    expect(within(fases).getByRole('button', { name: /Configuración/ })).toHaveAttribute('aria-current', 'step')
  })

  it('con el plan completo permite ir a la ejecución y volver', async () => {
    const user = userEvent.setup()
    const demo = estadoDemo('config')!
    montar(demo)
    const fases = screen.getByRole('navigation', { name: 'Fase del proyecto' })
    const ejecucion = within(fases).getByRole('button', { name: /Ejecución/ })
    expect(ejecucion).toBeEnabled()

    await user.click(ejecucion)
    expect(screen.getByRole('heading', { name: /Observaciones \(3\)/ })).toBeInTheDocument()
    expect(within(fases).getByRole('button', { name: /Ejecución/ })).toHaveAttribute('aria-current', 'step')

    await user.click(within(fases).getByRole('button', { name: /Configuración/ }))
    expect(screen.getByRole('heading', { name: 'Datos del proyecto' })).toBeInTheDocument()
  })
})

describe('guía de bienvenida', () => {
  it('se muestra a quien llega con la sesión vacía', () => {
    montar(estadoVacio())
    expect(screen.getByRole('heading', { name: /De la observación a la historia de usuario/ })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(4)
  })

  it('no se muestra si ya hay datos', () => {
    montar(estadoDemo('config')!)
    expect(screen.queryByRole('heading', { name: /De la observación a la historia de usuario/ })).not.toBeInTheDocument()
  })

  it('se puede ocultar y recuerda la decisión', async () => {
    const user = userEvent.setup()
    const { unmount } = montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Ocultar esta guía' }))
    expect(screen.queryByRole('heading', { name: /De la observación a la historia de usuario/ })).not.toBeInTheDocument()
    expect(localStorage.getItem('usabilidad.guia.oculta')).toBe('1')

    unmount()
    montar(estadoVacio())
    expect(screen.queryByRole('heading', { name: /De la observación a la historia de usuario/ })).not.toBeInTheDocument()
  })

  it('"Ver con datos de ejemplo" abre la ejecución con la demostración', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Ver con datos de ejemplo' }))
    expect(screen.getByRole('heading', { name: /Observaciones \(3\)/ })).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent('Datos de demostración')
  })

  it('"Empezar a configurar" lleva el foco al primer campo', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: /Empezar a configurar/ }))
    expect(screen.getByLabelText('Nombre del proyecto')).toHaveFocus()
  })

  it('no aparece al pasar a otros módulos', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Evaluación SUS' }))
    expect(screen.queryByRole('heading', { name: /De la observación a la historia de usuario/ })).not.toBeInTheDocument()
  })
})

describe('ayuda', () => {
  it('abre el diálogo con la guía y el glosario, y lo cierra con Escape devolviendo el foco', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    const boton = screen.getByRole('button', { name: 'Ayuda' })
    await user.click(boton)

    const dialogo = screen.getByRole('dialog', { name: 'Ayuda' })
    expect(within(dialogo).getByText('BV (Business Value)')).toBeInTheDocument()
    expect(within(dialogo).getByText(/Cociente de decisión/)).toBeInTheDocument()
    expect(within(dialogo).getByRole('button', { name: 'Cerrar' })).toHaveFocus()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(boton).toHaveFocus()
  })

  it('mantiene el foco dentro del diálogo al tabular', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Ayuda' }))
    const dialogo = screen.getByRole('dialog')
    await user.tab()
    expect(dialogo).toContainElement(document.activeElement as HTMLElement)
    await user.tab({ shift: true })
    expect(dialogo).toContainElement(document.activeElement as HTMLElement)
  })

  it('se cierra con el botón Cerrar', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Ayuda' }))
    await user.click(screen.getByRole('button', { name: 'Cerrar' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})

describe('estados vacíos', () => {
  it('la lista de observaciones orienta cuando está vacía', () => {
    const e = { ...estadoVacio(), fase: 'ejecucion' as const }
    montar(e)
    expect(screen.getByText('Aún no hay observaciones')).toBeInTheDocument()
    expect(screen.getByText('Registra la primera con el formulario.')).toBeInTheDocument()
  })
})
