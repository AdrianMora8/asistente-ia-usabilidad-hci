import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { SesionProvider } from '../state/SesionContext'
import { CLAVE_ALMACENAMIENTO, cargarGuardado, estadoVacio } from '../state/sesion'

beforeEach(() => localStorage.clear())

function montar() {
  render(
    <SesionProvider inicial={estadoVacio()} persistir={false}>
      <App />
    </SesionProvider>,
  )
}

describe('roles del equipo en el plan', () => {
  it('ofrece QA / Tester, Desarrollador Front y Desarrollador Back para completar', () => {
    montar()
    expect(screen.getByLabelText('Rol 1')).toHaveValue('QA / Tester')
    expect(screen.getByLabelText('Rol 2')).toHaveValue('Desarrollador Front')
    expect(screen.getByLabelText('Rol 3')).toHaveValue('Desarrollador Back')
    expect(screen.queryByLabelText('Scrum Master')).not.toBeInTheDocument()
  })

  it('permite agregar y quitar integrantes', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(screen.getByRole('button', { name: 'Agregar integrante' }))
    expect(screen.getByLabelText('Rol 4')).toHaveValue('')
    await user.click(screen.getByRole('button', { name: 'Quitar el integrante 4' }))
    expect(screen.queryByLabelText('Rol 4')).not.toBeInTheDocument()
  })

  it('avisa si alguien tiene nombre pero no rol, e ignora las filas sin nombre', async () => {
    const user = userEvent.setup()
    montar()
    await user.clear(screen.getByLabelText('Rol 1'))
    await user.type(screen.getByLabelText('Nombre 1'), 'Ana')
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Escribe el rol de cada persona que agregaste.')).toBeInTheDocument()
  })

  it('convierte el Product Owner y el Scrum Master de una sesión antigua en roles', () => {
    const base = estadoVacio()
    const antigua = {
      ...base,
      sesion: {
        ...base.sesion,
        proyecto: { nombre: 'Proyecto antiguo', productOwner: 'Ana', scrumMaster: 'Luis', fechaInicio: '2026-09-26' },
      },
    }
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(antigua))
    expect(cargarGuardado()?.sesion.proyecto.equipo).toEqual([
      { rol: 'Product Owner', nombre: 'Ana' },
      { rol: 'Scrum Master', nombre: 'Luis' },
    ])
  })
})
