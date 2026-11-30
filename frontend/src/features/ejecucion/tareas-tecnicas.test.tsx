import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { SesionProvider } from '../../state/SesionContext'
import { copiarEditable, esModificado, estadoDemo } from '../../state/sesion'
import type { Estado } from '../../state/sesion'

function montar(estado: Estado) {
  return render(
    <SesionProvider inicial={estado} persistir={false}>
      <App />
    </SesionProvider>,
  )
}

describe('tareas técnicas en la sugerencia de la IA', () => {
  it('se muestran en el bloque sugerido por la IA', () => {
    montar(estadoDemo('ia')!)
    expect(screen.getByRole('heading', { name: 'Tareas técnicas' })).toBeInTheDocument()
    expect(screen.getByText('Mover la tarjeta de asistencia a la parte superior del dashboard')).toBeInTheDocument()
  })

  it('se pueden editar, agregar y quitar antes de aceptar', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('ia')!)
    await user.click(screen.getByRole('button', { name: 'Editar' }))

    const primera = screen.getByLabelText('Tarea técnica 1')
    await user.clear(primera)
    await user.type(primera, 'Reubicar la tarjeta en la cabecera')
    await user.click(screen.getByRole('button', { name: '+ Agregar tarea técnica' }))
    await user.type(screen.getByLabelText('Tarea técnica 3'), 'Probar con tres participantes')
    await user.click(screen.getByRole('button', { name: 'Quitar tarea técnica 2' }))
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    const bloque = screen.getByRole('region', { name: 'Editado por ti' })
    expect(within(bloque).getByText('Reubicar la tarjeta en la cabecera')).toBeInTheDocument()
    expect(within(bloque).getByText('Probar con tres participantes')).toBeInTheDocument()
    expect(within(bloque).queryByText(/Aplicar el color de alerta/)).not.toBeInTheDocument()
  })

  it('exige al menos una tarea técnica al guardar', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('ia')!)
    await user.click(screen.getByRole('button', { name: 'Editar' }))
    await user.click(screen.getByRole('button', { name: 'Quitar tarea técnica 2' }))
    await user.click(screen.getByRole('button', { name: 'Quitar tarea técnica 1' }))
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(screen.getByText('Agrega al menos una tarea técnica.')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Editando análisis' })).toBeInTheDocument()
  })

  it('cambiar solo una tarea técnica cuenta como modificación', () => {
    const analisis = estadoDemo('ia')!.sesion.observaciones[1].analisis!
    const igual = copiarEditable(analisis)
    expect(esModificado(analisis, igual)).toBe(false)
    expect(esModificado(analisis, { ...igual, tareasTecnicas: [...igual.tareasTecnicas, 'Otra'] })).toBe(true)
  })

  it('un análisis guardado sin tareas técnicas no rompe la pantalla', () => {
    const e = estadoDemo('ia')!
    const o = e.sesion.observaciones[1]
    delete (o.analisisEditado as unknown as Record<string, unknown>).tareasTecnicas
    montar(e)
    expect(screen.getByRole('heading', { name: 'Tareas técnicas' })).toBeInTheDocument()
  })
})
