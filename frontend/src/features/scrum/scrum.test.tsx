import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { SesionProvider } from '../../state/SesionContext'
import { estadoVacio } from '../../state/sesion'
import { crearEstadoScrum } from './datos'
import {
  CLAVE_SCRUM,
  cargarScrum,
  cociente,
  estadoVecino,
  historiasPriorizadas,
  progresoSprint,
  reducerScrum,
  siguienteCodigoHistoria,
  siguienteIdTarea,
} from './estado'

describe('datos iniciales del SCRUM', () => {
  it('trae 6 sprints, 16 historias y tareas para cada sprint', () => {
    const e = crearEstadoScrum()
    expect(e.sprints).toHaveLength(6)
    expect(e.historias).toHaveLength(16)
    for (const s of e.sprints) expect(e.tareas.some((t) => t.sprintId === s.id)).toBe(true)
  })

  it('usa las fechas reales de Git en los sprints 1 a 4 y fechas futuras en 5 y 6', () => {
    const [s1, s2, s3, s4, s5, s6] = crearEstadoScrum().sprints
    expect([s1.inicio, s2.inicio, s3.inicio, s4.fin]).toEqual(['2026-09-14', '2026-09-27', '2026-09-27', '2026-09-28'])
    expect([s1, s2, s3, s4].every((s) => s.origenFechas === 'git' && s.estado === 'cerrado')).toBe(true)
    expect([s5, s6].every((s) => s.origenFechas === 'planificado')).toBe(true)
    expect(s5.inicio >= '2026-11-25').toBe(true)
  })

  it('cada tarea apunta a una historia y a un sprint existentes', () => {
    const e = crearEstadoScrum()
    for (const t of e.tareas) {
      expect(e.historias.some((h) => h.id === t.historiaId)).toBe(true)
      expect(e.sprints.some((s) => s.id === t.sprintId)).toBe(true)
    }
  })

  it('marca como borrador la retrospectiva precargada', () => {
    expect(crearEstadoScrum().retros.every((r) => r.borrador)).toBe(true)
  })
})

describe('lógica del SCRUM', () => {
  it('calcula el cociente de decisión y prioriza de mayor a menor', () => {
    expect(cociente({ businessValue: 10, storyPoints: 4 })).toBe(2.5)
    const orden = historiasPriorizadas(crearEstadoScrum().historias)
    expect(orden[0].codigo).toBe('HU05')
    const cocientes = orden.map(cociente)
    expect([...cocientes].sort((a, b) => b - a)).toEqual(cocientes)
  })

  it('genera el siguiente código de historia y el siguiente id de tarea', () => {
    const e = crearEstadoScrum()
    expect(siguienteCodigoHistoria(e.historias)).toBe('HU17')
    expect(siguienteIdTarea(e.tareas)).toBe(`t${e.tareas.length + 1}`)
  })

  it('mueve una tarea entre columnas y calcula el progreso', () => {
    const e = crearEstadoScrum()
    const antes = progresoSprint(e.tareas, 'sprint-5')
    const pendiente = e.tareas.find((t) => t.sprintId === 'sprint-5' && t.estado === 'pendiente')!
    const despues = reducerScrum(e, { tipo: 'TAREA_MOVER', id: pendiente.id, estado: 'terminado' })
    expect(progresoSprint(despues.tareas, 'sprint-5').terminadas).toBe(antes.terminadas + 1)
  })

  it('no permite pasar de la primera ni de la última columna', () => {
    expect(estadoVecino('pendiente', -1)).toBeNull()
    expect(estadoVecino('terminado', 1)).toBeNull()
    expect(estadoVecino('en_progreso', 1)).toBe('revision')
  })

  it('al eliminar una historia elimina también sus tareas', () => {
    const e = crearEstadoScrum()
    const despues = reducerScrum(e, { tipo: 'HISTORIA_ELIMINAR', id: 'HU14' })
    expect(despues.historias.some((h) => h.id === 'HU14')).toBe(false)
    expect(despues.tareas.some((t) => t.historiaId === 'HU14')).toBe(false)
  })

  it('guarda una retrospectiva nueva y reemplaza la existente', () => {
    let e = crearEstadoScrum()
    const retro = { sprintId: 'sprint-5', bien: ['a'], mal: [], acuerdos: [], borrador: false }
    e = reducerScrum(e, { tipo: 'RETRO_GUARDAR', retro })
    e = reducerScrum(e, { tipo: 'RETRO_GUARDAR', retro: { ...retro, bien: ['b'] } })
    expect(e.retros.filter((r) => r.sprintId === 'sprint-5')).toEqual([{ ...retro, bien: ['b'] }])
  })

  it('recupera los datos guardados y vuelve a los iniciales si están dañados', () => {
    localStorage.setItem(CLAVE_SCRUM, '{no es json')
    expect(cargarScrum().sprints).toHaveLength(6)
    const e = reducerScrum(crearEstadoScrum(), { tipo: 'TAREA_ELIMINAR', id: 't01' })
    localStorage.setItem(CLAVE_SCRUM, JSON.stringify(e))
    expect(cargarScrum().tareas.some((t) => t.id === 't01')).toBe(false)
    localStorage.clear()
  })
})

describe('módulo SCRUM en la aplicación', () => {
  beforeEach(() => localStorage.clear())

  async function abrir() {
    const user = userEvent.setup()
    render(
      <SesionProvider inicial={estadoVacio()} persistir={false}>
        <App />
      </SesionProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Planificación SCRUM' }))
    return user
  }

  it('abre el tablero del sprint en curso con sus cuatro columnas', async () => {
    await abrir()
    expect(screen.getByRole('heading', { name: 'Sprint board' })).toBeInTheDocument()
    for (const nombre of ['Pendiente', 'En progreso', 'En revisión', 'Terminado']) {
      expect(screen.getByRole('region', { name: nombre })).toBeInTheDocument()
    }
    expect(screen.getByText('Fechas planificadas')).toBeInTheDocument()
  })

  it('mueve una tarea a la siguiente columna con el botón', async () => {
    const user = await abrir()
    const pendiente = screen.getByRole('region', { name: 'Pendiente' })
    const boton = within(pendiente).getAllByRole('button', { name: /^Mover .* a En progreso$/ })[0]
    await user.click(boton)
    expect(within(screen.getByRole('region', { name: 'En progreso' })).getAllByRole('listitem')).toHaveLength(1)
  })

  it('valida y agrega una tarea nueva al sprint', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Agregar tarea' }))
    expect(screen.getByText('Describe la tarea (entre 5 y 150 caracteres).')).toBeInTheDocument()
    expect(screen.getByText('Selecciona la historia a la que pertenece.')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Tarea'), 'Probar el tablero con el equipo')
    await user.selectOptions(screen.getByLabelText('Historia de usuario'), 'HU13')
    await user.selectOptions(screen.getByLabelText('Responsable'), 'Sebas')
    await user.click(screen.getByRole('button', { name: 'Agregar tarea' }))
    expect(screen.getByText('Probar el tablero con el equipo')).toBeInTheDocument()
  })

  it('muestra el backlog priorizado y permite agregar una historia', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Product Backlog' }))
    const filas = screen.getAllByRole('row')
    expect(within(filas[1]).getByText('HU05')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Agregar historia' }))
    expect(screen.getByText('Describe la historia (entre 5 y 200 caracteres).')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Historia de usuario'), 'Compartir el informe con el docente')
    await user.click(screen.getByRole('button', { name: 'Agregar historia' }))
    expect(screen.getByText('HU17')).toBeInTheDocument()
  })

  it('muestra la retrospectiva en borrador y la guarda', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Retrospectiva' }))
    await user.selectOptions(screen.getByLabelText('Sprint'), 'sprint-4')
    expect(screen.getByRole('note')).toHaveTextContent('Borrador')
    await user.click(screen.getByRole('button', { name: 'Guardar retrospectiva' }))
    expect(screen.getByText('Retrospectiva guardada.')).toBeInTheDocument()
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
  })
})
