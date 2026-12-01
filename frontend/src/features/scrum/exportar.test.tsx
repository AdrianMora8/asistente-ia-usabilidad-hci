import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { SesionProvider } from '../../state/SesionContext'
import { estadoVacio } from '../../state/sesion'
import { descargarArchivo } from '../export/descargas'
import { crearEstadoScrum } from './datos'
import { reducerScrum } from './estado'
import { generarMarkdownScrum } from './exportar'

vi.mock('../export/descargas', () => ({ descargarArchivo: vi.fn(), generarPdf: vi.fn() }))

const AHORA = new Date(2026, 10, 30, 22, 0)

describe('evidencia de SCRUM en Markdown', () => {
  const md = generarMarkdownScrum(crearEstadoScrum(), AHORA)

  it('incluye el Product Backlog priorizado con su cociente', () => {
    expect(md).toContain('## Product Backlog (priorizado por cociente de decisión')
    expect(md).toContain('| HU05 | Ver un estado de "cargando" mientras la IA procesa la observación | 5 | 1 | 5.00 | Sprint 2 |')
    expect(md.indexOf('| HU05 |')).toBeLessThan(md.indexOf('| HU11 |'))
  })

  it('resume los sprints con su avance y el origen de sus fechas', () => {
    expect(md).toContain('| Sprint 1 | 14/09/2026 | Commits de Git | Cerrado | 5 de 5 (100 %) |')
    expect(md).toContain('| Sprint 5 | 25/11/2026 al 29/11/2026 | Planificadas | En curso | 9 de 12 (75 %) |')
  })

  it('trae un Sprint Backlog por sprint con sus tareas y responsables', () => {
    expect(md.match(/^## Sprint Backlog: /gm)).toHaveLength(6)
    expect(md).toContain('| Escribir el prompt del sistema y el servicio de Gemini | HU02 | Cristian | Terminado |')
    expect(md).toContain('| Probar la IA con una clave real de Gemini | HU02 | — | Pendiente |')
  })

  it('marca la retrospectiva precargada como borrador y las revisiones sin notas', () => {
    expect(md).toContain('Retrospectiva (borrador por confirmar por el equipo)')
    expect(md).toContain('**Revisión del sprint:** _Sin notas registradas._')
  })

  it('incluye las notas de revisión y la explicación del cronograma cuando existen', () => {
    let e = crearEstadoScrum()
    e = reducerScrum(e, { tipo: 'REVISION_GUARDAR', revision: { sprintId: 'sprint-5', notas: 'Se demostró el dashboard' } })
    e = reducerScrum(e, { tipo: 'CRONOGRAMA_GUARDAR', nota: 'Se amplió el alcance con la guía' })
    const conNotas = generarMarkdownScrum(e, AHORA)
    expect(conNotas).toContain('**Revisión del sprint:** Se demostró el dashboard')
    expect(conNotas).toContain('**Explicación del equipo:** Se amplió el alcance con la guía')
  })

  it('compara el cronograma de la guía con lo registrado', () => {
    expect(md).toContain('| Sprint 1 | 10–11 | 12/10 al 23/10/2026 |')
    expect(md).toContain('El plan de la guía tiene 4 sprints; el equipo registró 6.')
  })

  it('escapa las barras verticales de los textos', () => {
    let e = crearEstadoScrum()
    e = reducerScrum(e, { tipo: 'TAREA_AGREGAR', tarea: { id: 't99', historiaId: 'HU01', sprintId: 'sprint-5', titulo: 'A | B', responsable: '', estado: 'pendiente' } })
    expect(generarMarkdownScrum(e, AHORA)).toContain('| A \\| B | HU01 |')
  })
})

describe('descarga de la evidencia desde la aplicación', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(descargarArchivo).mockClear()
  })

  it('el botón descarga el archivo con el nombre esperado', async () => {
    const user = userEvent.setup()
    render(
      <SesionProvider inicial={estadoVacio()} persistir={false}>
        <App />
      </SesionProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Planificación SCRUM' }))
    await user.click(screen.getByRole('button', { name: 'Descargar evidencia (.md)' }))
    const [nombre, contenido, tipo] = vi.mocked(descargarArchivo).mock.calls[0]
    expect(nombre).toMatch(/^evidencia-scrum-\d{4}-\d{2}-\d{2}\.md$/)
    expect(contenido).toContain('## Sprint Backlog: Sprint 5')
    expect(tipo).toContain('text/markdown')
  })
})
