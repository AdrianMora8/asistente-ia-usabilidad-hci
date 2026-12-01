import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { estadoDemo } from '../../state/sesion'
import { ExportPanel } from './ExportPanel'

const html2pdfMock = vi.hoisted(() => {
  const guardar = vi.fn().mockResolvedValue(undefined)
  const trabajador = { set: vi.fn().mockReturnThis(), from: vi.fn().mockReturnThis(), save: guardar }
  return { guardar, trabajador }
})

vi.mock('html2pdf.js', () => ({ default: () => html2pdfMock.trabajador }))

const conHallazgos = () => estadoDemo('refinadas')!.sesion
const sinHallazgos = () => estadoDemo('obs')!.sesion

afterEach(() => {
  vi.restoreAllMocks()
  html2pdfMock.guardar.mockClear()
  html2pdfMock.guardar.mockResolvedValue(undefined)
})

describe('ExportPanel', () => {
  it('abre en la vista PDF con los indicadores y los hallazgos', () => {
    render(<ExportPanel sesion={conHallazgos()} onCerrar={() => {}} />)
    expect(screen.getByRole('tab', { name: 'Vista PDF', selected: true })).toBeInTheDocument()
    expect(screen.getByText('Tasa de éxito')).toBeInTheDocument()
    expect(screen.getByText('33 %')).toBeInTheDocument()
    expect(screen.getAllByText(/H1 · P1-T1/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('heading', { name: 'Sprint Backlog priorizado' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Imprimir' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Descargar PDF' })).toBeEnabled()
  })

  it('cambia a la vista Markdown y muestra el texto original', async () => {
    const user = userEvent.setup()
    render(<ExportPanel sesion={conHallazgos()} onCerrar={() => {}} />)
    await user.click(screen.getByRole('tab', { name: 'Vista Markdown' }))
    expect(screen.getByLabelText('Contenido Markdown')).toHaveTextContent(
      '# Sprint Backlog (borrador asistido por IA) — Dashboard Estudiantil UTA',
    )
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Descargar .md' })).toBeInTheDocument()
  })

  it('copia el Markdown al portapapeles y avisa', async () => {
    const user = userEvent.setup()
    const escribir = vi.spyOn(navigator.clipboard, 'writeText')
    render(<ExportPanel sesion={conHallazgos()} onCerrar={() => {}} />)
    await user.click(screen.getByRole('tab', { name: 'Vista Markdown' }))
    await user.click(screen.getByRole('button', { name: 'Copiar' }))
    expect(escribir).toHaveBeenCalledTimes(1)
    expect(String(escribir.mock.calls[0][0])).toContain('## Hallazgos')
    expect(await screen.findByText('Markdown copiado al portapapeles.')).toBeInTheDocument()
  })

  it('avisa cuando no se puede copiar', async () => {
    const user = userEvent.setup()
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denegado'))
    render(<ExportPanel sesion={conHallazgos()} onCerrar={() => {}} />)
    await user.click(screen.getByRole('tab', { name: 'Vista Markdown' }))
    await user.click(screen.getByRole('button', { name: 'Copiar' }))
    expect(await screen.findByText(/No se pudo copiar/)).toBeInTheDocument()
  })

  it('descarga el archivo .md con el nombre esperado', async () => {
    const user = userEvent.setup()
    const crearUrl = vi.fn(() => 'blob:prueba')
    const revocarUrl = vi.fn()
    Object.assign(URL, { createObjectURL: crearUrl, revokeObjectURL: revocarUrl })
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    let nombre = ''
    clic.mockImplementation(function (this: HTMLAnchorElement) {
      nombre = this.download
    })

    render(<ExportPanel sesion={conHallazgos()} onCerrar={() => {}} />)
    await user.click(screen.getByRole('tab', { name: 'Vista Markdown' }))
    await user.click(screen.getByRole('button', { name: 'Descargar .md' }))

    expect(clic).toHaveBeenCalledTimes(1)
    expect(nombre).toMatch(/^sprint-backlog-dashboard-estudiantil-uta-\d{4}-\d{2}-\d{2}\.md$/)
    expect(crearUrl).toHaveBeenCalledTimes(1)
    expect(revocarUrl).toHaveBeenCalledWith('blob:prueba')
    expect(screen.getByText('Archivo Markdown descargado.')).toBeInTheDocument()
  })

  it('descarga el PDF con html2pdf y el nombre esperado', async () => {
    const user = userEvent.setup()
    render(<ExportPanel sesion={conHallazgos()} onCerrar={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Descargar PDF' }))

    await waitFor(() => expect(html2pdfMock.guardar).toHaveBeenCalledTimes(1))
    const opciones = html2pdfMock.trabajador.set.mock.calls[0][0]
    expect(opciones.filename).toMatch(/^sprint-backlog-dashboard-estudiantil-uta-\d{4}-\d{2}-\d{2}\.pdf$/)
    expect(opciones.jsPDF.format).toBe('a4')
    expect(await screen.findByText('PDF descargado.')).toBeInTheDocument()
  })

  it('avisa cuando falla la generación del PDF', async () => {
    const user = userEvent.setup()
    html2pdfMock.guardar.mockRejectedValue(new Error('fallo'))
    render(<ExportPanel sesion={conHallazgos()} onCerrar={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Descargar PDF' }))
    expect(await screen.findByText('No se pudo generar el PDF. Inténtalo de nuevo.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Descargar PDF' })).toBeEnabled()
  })

  it('imprime con window.print', async () => {
    const user = userEvent.setup()
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {})
    render(<ExportPanel sesion={conHallazgos()} onCerrar={() => {}} />)
    await user.click(screen.getByRole('button', { name: 'Imprimir' }))
    expect(imprimir).toHaveBeenCalledTimes(1)
  })

  it('se cierra con el botón y con la tecla Escape', async () => {
    const user = userEvent.setup()
    const cerrar = vi.fn()
    render(<ExportPanel sesion={conHallazgos()} onCerrar={cerrar} />)
    await user.click(screen.getByRole('button', { name: 'Cerrar' }))
    await user.keyboard('{Escape}')
    expect(cerrar).toHaveBeenCalledTimes(2)
  })

  it('sin hallazgos muestra el aviso y deshabilita las acciones', async () => {
    const user = userEvent.setup()
    render(<ExportPanel sesion={sinHallazgos()} onCerrar={() => {}} />)
    expect(screen.getByText(/No hay hallazgos refinados para exportar/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Imprimir' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Descargar PDF' })).toBeDisabled()
    await user.click(screen.getByRole('tab', { name: 'Vista Markdown' }))
    expect(screen.getByRole('button', { name: 'Copiar' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Descargar .md' })).toBeDisabled()
  })
})