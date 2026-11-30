import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { SesionProvider } from '../../state/SesionContext'
import { estadoVacio } from '../../state/sesion'
import { crearEstadoScrum, PLAN_ORIGINAL } from './datos'
import { CLAVE_SCRUM, cargarScrum, reducerScrum, resumenRevision } from './estado'

describe('resumen de la revisión', () => {
  const estado = crearEstadoScrum()

  it('un sprint cerrado tiene todo entregado y nada pendiente', () => {
    const r = resumenRevision(estado, 'sprint-1')
    expect(r.progreso).toEqual({ total: 5, terminadas: 5, porcentaje: 100 })
    expect(r.entregadas).toHaveLength(5)
    expect(r.pendientes).toHaveLength(0)
    expect(r.historias.every((h) => h.estado === 'entregada')).toBe(true)
  })

  it('el sprint en curso separa lo entregado de lo pendiente', () => {
    const r = resumenRevision(estado, 'sprint-5')
    expect(r.progreso.total).toBe(12)
    expect(r.entregadas).toHaveLength(9)
    expect(r.pendientes.map((t) => t.estado).sort()).toEqual(['pendiente', 'pendiente', 'revision'])
    expect(r.entregadas.length + r.pendientes.length).toBe(r.progreso.total)
  })

  it('marca una historia como en curso cuando solo parte de sus tareas está terminada', () => {
    const r = resumenRevision(estado, 'sprint-5')
    const hu02 = r.historias.find((h) => h.historia.codigo === 'HU02')!
    expect(hu02).toMatchObject({ terminadas: 2, total: 3, estado: 'en_curso' })
    const hu13 = r.historias.find((h) => h.historia.codigo === 'HU13')!
    expect(hu13.estado).toBe('en_curso')
  })

  it('un sprint planificado sin avance está pendiente', () => {
    const r = resumenRevision(estado, 'sprint-6')
    expect(r.progreso.porcentaje).toBe(0)
    expect(r.historias.every((h) => h.estado === 'pendiente')).toBe(true)
  })

  it('solo lista las historias que tienen tareas en ese sprint', () => {
    const codigos = resumenRevision(estado, 'sprint-2').historias.map((h) => h.historia.codigo)
    expect(codigos).not.toContain('HU05')
    expect(codigos).toContain('HU06')
  })
})

describe('estado de la revisión y del cronograma', () => {
  it('guarda y reemplaza las notas de la revisión de un sprint', () => {
    let e = crearEstadoScrum()
    e = reducerScrum(e, { tipo: 'REVISION_GUARDAR', revision: { sprintId: 'sprint-5', notas: 'Primera versión' } })
    e = reducerScrum(e, { tipo: 'REVISION_GUARDAR', revision: { sprintId: 'sprint-5', notas: 'Versión final' } })
    expect(e.revisiones).toEqual([{ sprintId: 'sprint-5', notas: 'Versión final' }])
  })

  it('guarda la explicación del cronograma', () => {
    const e = reducerScrum(crearEstadoScrum(), { tipo: 'CRONOGRAMA_GUARDAR', nota: 'Se amplió el alcance' })
    expect(e.notaCronograma).toBe('Se amplió el alcance')
  })

  it('restablecer borra las notas', () => {
    let e = reducerScrum(crearEstadoScrum(), { tipo: 'CRONOGRAMA_GUARDAR', nota: 'x' })
    e = reducerScrum(e, { tipo: 'RESTABLECER' })
    expect(e.notaCronograma).toBe('')
    expect(e.revisiones).toEqual([])
  })

  it('completa los campos nuevos en datos guardados antes de existir la revisión', () => {
    const antiguo = JSON.parse(JSON.stringify(crearEstadoScrum())) as Record<string, unknown>
    delete antiguo.revisiones
    delete antiguo.notaCronograma
    localStorage.setItem(CLAVE_SCRUM, JSON.stringify(antiguo))
    const cargado = cargarScrum()
    expect(cargado.revisiones).toEqual([])
    expect(cargado.notaCronograma).toBe('')
    expect(cargado.sprints).toHaveLength(6)
    localStorage.clear()
  })

  it('el plan original de la guía tiene 4 sprints entre las semanas 10 y 16', () => {
    expect(PLAN_ORIGINAL).toHaveLength(4)
    expect(PLAN_ORIGINAL[0]).toMatchObject({ semanas: '10–11', fechas: '12/10 al 23/10/2026' })
    expect(PLAN_ORIGINAL[3]).toMatchObject({ semanas: '16', fechas: '23/11 al 27/11/2026' })
  })
})

describe('pantalla de revisión del sprint', () => {
  beforeEach(() => localStorage.clear())

  async function abrir() {
    const user = userEvent.setup()
    render(
      <SesionProvider inicial={estadoVacio()} persistir={false}>
        <App />
      </SesionProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Planificación SCRUM' }))
    await user.click(screen.getByRole('button', { name: 'Revisión del sprint' }))
    return user
  }

  it('abre el sprint en curso con lo entregado y lo pendiente', async () => {
    await abrir()
    expect(screen.getByRole('heading', { name: 'Revisión del sprint' })).toBeInTheDocument()
    expect(screen.getByText('9 de 12 tareas terminadas (75 %)')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Entregado (9)' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Pendiente (3)' })).toBeInTheDocument()
    expect(screen.getByText(/Probar la IA con una clave real de Gemini/)).toBeInTheDocument()
  })

  it('cambia de sprint y actualiza el avance', async () => {
    const user = await abrir()
    await user.selectOptions(screen.getByLabelText('Sprint'), 'sprint-1')
    expect(screen.getByText('5 de 5 tareas terminadas (100 %)')).toBeInTheDocument()
    expect(screen.getByText('No quedó nada pendiente.')).toBeInTheDocument()
    expect(screen.getByText('Fechas de los commits de Git')).toBeInTheDocument()
  })

  it('guarda las notas de la revisión de cada sprint por separado', async () => {
    const user = await abrir()
    await user.type(screen.getByLabelText('Resultado de la revisión'), 'Se demostró el dashboard')
    await user.click(screen.getByRole('button', { name: 'Guardar revisión' }))
    expect(screen.getByText('Revisión guardada.')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(CLAVE_SCRUM)!).revisiones).toEqual([
      { sprintId: 'sprint-5', notas: 'Se demostró el dashboard' },
    ])

    await user.selectOptions(screen.getByLabelText('Sprint'), 'sprint-6')
    expect(screen.getByLabelText('Resultado de la revisión')).toHaveValue('')
  })

  it('compara el plan de la guía con lo registrado', async () => {
    await abrir()
    const tablas = screen.getAllByRole('table')
    const plan = tablas.find((t) => within(t).queryByText('Plan de la guía') === null && within(t).queryByText('12/10 al 23/10/2026'))!
    expect(within(plan).getAllByRole('row')).toHaveLength(5)
    expect(
      screen.getByText('El plan de la guía tiene 4 sprints; el equipo registró 6.'),
    ).toBeInTheDocument()
    expect(screen.getByText(/se reconstruyeron con las fechas de los commits/)).toHaveTextContent(
      '14/09/2026 al 28/09/2026',
    )
    expect(screen.getByText(/se planificaron hacia adelante/)).toHaveTextContent('25/11/2026 al 02/12/2026')
  })

  it('guarda la explicación del cronograma', async () => {
    const user = await abrir()
    await user.type(screen.getByLabelText('Explicación del equipo sobre los cambios'), 'Se amplió el alcance con la guía')
    await user.click(screen.getByRole('button', { name: 'Guardar explicación' }))
    expect(screen.getByText('Explicación guardada.')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(CLAVE_SCRUM)!).notaCronograma).toBe('Se amplió el alcance con la guía')
  })
})
