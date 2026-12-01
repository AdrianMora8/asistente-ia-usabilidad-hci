import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { ReportePDF } from '../features/export/ReportePDF'
import { generarMarkdown } from '../features/export/markdown'
import { SesionProvider } from '../state/SesionContext'
import { CLAVE_ALMACENAMIENTO, cargarGuardado, crearEjemplo, estadoDemo, estadoVacio } from '../state/sesion'
import type { Estado } from '../state/sesion'

function montar(estado: Estado) {
  return render(
    <SesionProvider inicial={estado} persistir={false}>
      <App />
    </SesionProvider>,
  )
}

beforeEach(() => localStorage.clear())

describe('plan de la evaluación: asistente de configuración', () => {
  it('pide el objetivo y el alcance antes de pasar a los participantes', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    await user.type(screen.getByLabelText('Nombre del proyecto'), 'Proyecto de prueba')
    await user.type(screen.getByLabelText('Fecha de inicio'), '2026-09-26')
    await user.type(screen.getByLabelText('Product Owner'), 'Ana')
    await user.type(screen.getByLabelText('Scrum Master'), 'Luis')
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    expect(screen.getByText('Describe el objetivo de la evaluación (entre 10 y 300 caracteres).')).toBeInTheDocument()
    expect(screen.getByText('Indica el alcance: qué se evalúa y qué no (entre 10 y 300 caracteres).')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('Objetivo de la evaluación')).toHaveFocus())
    expect(screen.getByRole('heading', { name: 'Datos del proyecto' })).toBeInTheDocument()
  }, 20000)

  it('pide el criterio de éxito de cada tarea antes de comenzar la ejecución', async () => {
    const user = userEvent.setup()
    const e = estadoDemo('config')!
    e.paso = 3
    e.sesion.tareas = e.sesion.tareas.map((t) => ({ ...t, criterioExito: '' }))
    montar(e)
    await user.click(screen.getByRole('button', { name: 'Comenzar ejecución' }))
    expect(screen.getAllByText('Define cuándo se considera lograda la tarea (entre 5 y 200 caracteres).')).toHaveLength(3)
    await waitFor(() => expect(screen.getByLabelText('Criterio de éxito de T1')).toHaveFocus())

    await user.type(screen.getByLabelText('Criterio de éxito de T1'), 'Lo logra sin ayuda')
    await user.type(screen.getByLabelText('Criterio de éxito de T2'), 'Lo logra sin ayuda')
    await user.type(screen.getByLabelText('Criterio de éxito de T3'), 'Lo logra sin ayuda')
    await user.click(screen.getByRole('button', { name: 'Comenzar ejecución' }))
    expect(screen.getByRole('heading', { name: /Observaciones \(3\)/ })).toBeInTheDocument()
  }, 20000)

  it('no deja pasar a la ejecución desde las fases si falta el plan', () => {
    const e = estadoDemo('config')!
    e.sesion.proyecto = { ...e.sesion.proyecto, objetivo: '' }
    montar(e)
    expect(within(screen.getByRole('navigation', { name: 'Fase del proyecto' })).getByRole('button', { name: /Ejecución/ })).toBeDisabled()
  })
})

describe('plan de la evaluación: consulta en la ejecución', () => {
  it('muestra el objetivo, el alcance, los participantes y los criterios de éxito', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('obs')!)
    await user.click(screen.getByText('Plan de la evaluación'))
    expect(screen.getByText(/Comprobar si el estudiante encuentra sus notas/)).toBeInTheDocument()
    expect(screen.getByText(/No incluye el módulo de pagos/)).toBeInTheDocument()
    expect(screen.getByText(/P1 \(Estudiante 3er nivel\)/)).toBeInTheDocument()
    const fila = screen.getByRole('row', { name: /T2 — Consultar el porcentaje de asistencia/ })
    expect(fila).toHaveTextContent('Lo encuentra sin ayuda en menos de 40 segundos')
  })
})

describe('plan de la evaluación: exportaciones', () => {
  const AHORA = new Date(2026, 10, 30, 22, 0)

  it('el Markdown incluye el plan antes de los indicadores', () => {
    const md = generarMarkdown(estadoDemo('refinadas')!.sesion, AHORA)
    expect(md).toContain('## Plan de la evaluación')
    expect(md).toContain('| T1 — Encontrar el promedio de notas del semestre | Lo encuentra sin ayuda en menos de 30 segundos |')
    expect(md.indexOf('## Plan de la evaluación')).toBeLessThan(md.indexOf('## Resumen'))
  })

  it('el Markdown no falla con sesiones antiguas sin objetivo ni criterios', () => {
    const sesion = crearEjemplo()
    const antigua = {
      ...sesion,
      proyecto: { nombre: 'X', productOwner: 'A', scrumMaster: 'B', fechaInicio: '2026-09-26' },
      tareas: [{ id: 'T1', descripcion: 'Buscar algo' }],
    } as never
    const md = generarMarkdown(antigua, AHORA)
    expect(md).not.toContain('**Objetivo:**')
    expect(md).toContain('| T1 — Buscar algo | — |')
  })

  it('el PDF muestra el plan con los criterios de éxito', () => {
    render(<ReportePDF sesion={crearEjemplo()} ahora={AHORA} />)
    const plan = screen.getByRole('region', { name: 'Plan de la evaluación' })
    expect(plan).toHaveTextContent('Objetivo: Comprobar si el estudiante encuentra sus notas')
    expect(plan).toHaveTextContent('T3 — Ver las tareas pendientes · Éxito: Ve la lista sin ayuda y sin errores')
  })
})

describe('plan de la evaluación: sesiones guardadas antes de existir los campos', () => {
  it('se cargan con el objetivo, el alcance y los criterios vacíos', () => {
    const antigua = JSON.parse(JSON.stringify(estadoDemo('obs')!)) as Estado
    const proyecto = antigua.sesion.proyecto as unknown as Record<string, unknown>
    delete proyecto.objetivo
    delete proyecto.alcance
    antigua.sesion.tareas.forEach((t) => delete (t as unknown as Record<string, unknown>).criterioExito)
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(antigua))

    const cargada = cargarGuardado()!
    expect(cargada.sesion.proyecto.objetivo).toBe('')
    expect(cargada.sesion.proyecto.alcance).toBe('')
    expect(cargada.sesion.tareas.every((t) => t.criterioExito === '')).toBe(true)
  })
})
