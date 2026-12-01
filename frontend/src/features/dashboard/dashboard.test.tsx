import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { SesionProvider } from '../../state/SesionContext'
import { estadoDemo } from '../../state/sesion'
import type { Sesion } from '../../types/contrato'
import {
  distribucionResultados,
  filtrarSesion,
  metricasPorTarea,
  problemasFrecuentes,
  SIN_FILTRO,
} from './metricas'

const refinadas = (): Sesion => estadoDemo('refinadas')!.sesion

describe('métricas del dashboard', () => {
  it('filtra por participante y por tarea', () => {
    const s = refinadas()
    expect(filtrarSesion(s, SIN_FILTRO).observaciones).toHaveLength(3)
    expect(filtrarSesion(s, { participanteId: 'P1', tareaId: '' }).observaciones).toHaveLength(2)
    expect(filtrarSesion(s, { participanteId: '', tareaId: 'T1' }).observaciones).toHaveLength(2)
    expect(filtrarSesion(s, { participanteId: 'P2', tareaId: 'T2' }).observaciones).toHaveLength(0)
  })

  it('cuenta la distribución de resultados', () => {
    expect(distribucionResultados(refinadas())).toEqual({ si: 1, con_ayuda: 1, no: 1 })
  })

  it('calcula el desempeño por tarea y omite tareas sin observaciones', () => {
    const filas = metricasPorTarea(refinadas())
    expect(filas.map((f) => f.tarea.id)).toEqual(['T1', 'T2'])
    expect(filas[0]).toMatchObject({
      observaciones: 2,
      tasaExito: 50,
      tiempoPromedio: 36,
      errores: 4,
      satisfaccionPromedio: 2.5,
    })
    expect(filas[1]).toMatchObject({ observaciones: 1, tasaExito: 0, errores: 2, satisfaccionPromedio: 3 })
  })

  it('devuelve satisfacción nula si ninguna observación la registró', () => {
    const s = refinadas()
    s.observaciones = s.observaciones.map((o) => ({ ...o, satisfaccion: undefined }))
    expect(metricasPorTarea(s)[0].satisfaccionPromedio).toBeNull()
  })

  it('agrupa los problemas repetidos sin distinguir mayúsculas', () => {
    const s = refinadas()
    s.observaciones[0].problemaDetectado = 'Jerarquía visual débil'
    s.observaciones[1].problemaDetectado = ' jerarquía visual DÉBIL '
    expect(problemasFrecuentes(s)).toEqual([{ texto: 'Jerarquía visual débil', veces: 2 }])
  })
})

describe('pestaña Dashboard', () => {
  function montar() {
    return render(
      <SesionProvider inicial={estadoDemo('refinadas')!} persistir={false}>
        <App />
      </SesionProvider>,
    )
  }

  it('muestra indicadores y se filtra por participante', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(screen.getByRole('button', { name: 'Dashboard' }))

    expect(screen.getByRole('heading', { name: 'Dashboard de resultados' })).toBeInTheDocument()
    expect(screen.getByText('3 observaciones en el análisis')).toBeInTheDocument()
    expect(screen.getByText('33 %')).toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Filtrar por participante'), 'P2')
    expect(screen.getByText('1 observación en el análisis')).toBeInTheDocument()
    expect(screen.getAllByText('1 / 5')).toHaveLength(2)

    await user.selectOptions(screen.getByLabelText('Filtrar por tarea'), 'T2')
    expect(screen.getByText('No hay observaciones que coincidan con el filtro.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Quitar filtros' }))
    expect(screen.getByText('3 observaciones en el análisis')).toBeInTheDocument()
  })

  it('lista el desempeño por tarea en una tabla', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(screen.getByRole('button', { name: 'Dashboard' }))
    const tabla = within(screen.getByRole('region', { name: 'Dashboard de resultados' })).getByRole('table')
    expect(within(tabla).getAllByRole('row')).toHaveLength(3)
  })

  it('permite volver a la vista de observaciones', async () => {
    const user = userEvent.setup()
    montar()
    await user.click(screen.getByRole('button', { name: 'Dashboard' }))
    await user.click(screen.getByRole('button', { name: 'Observaciones' }))
    expect(screen.getByRole('heading', { name: 'Observaciones (3)' })).toBeInTheDocument()
  })
})
