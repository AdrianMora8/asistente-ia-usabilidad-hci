import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { SesionProvider } from '../state/SesionContext'
import { estadoDemo, estadoVacio } from '../state/sesion'
import type { Estado } from '../state/sesion'

const respuestaIA = {
  origen: 'gemini',
  historiaUsuario: 'Como estudiante, quiero ver mi asistencia, para consultarla rápido.',
  criteriosAceptacion: ['La asistencia es visible', 'La asistencia usa color de alerta'],
  tareasTecnicas: ['Mover la tarjeta de asistencia a la parte superior'],
  severidad: 'media',
  prioridad: 'media',
  recomendacion: 'Subir la tarjeta de asistencia.',
}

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

describe('configuración', () => {
  it('no avanza con campos vacíos y muestra los errores', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))
    expect(screen.getByText('Escribe el nombre del Product Owner.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Datos del proyecto' })).toBeInTheDocument()
  })

  it('permite completar los 3 pasos y llegar a la ejecución', async () => {
    const user = userEvent.setup()
    montar(estadoVacio())

    await user.type(screen.getByLabelText('Nombre del proyecto'), 'Proyecto de prueba')
    await user.type(screen.getByLabelText('Objetivo de la evaluación'), 'Comprobar si se encuentra la asistencia')
    await user.type(screen.getByLabelText('Alcance'), 'Pantallas de inicio y asistencia')
    await user.type(screen.getByLabelText('Fecha de inicio'), '2026-09-26')
    await user.type(screen.getByLabelText('Product Owner'), 'Ana')
    await user.type(screen.getByLabelText('Scrum Master'), 'Luis')
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    await user.click(screen.getByRole('button', { name: '+ Agregar participante' }))
    await user.type(screen.getByLabelText('Perfil de P1'), 'Estudiante')
    await user.click(screen.getByRole('button', { name: 'Siguiente' }))

    await user.click(screen.getByRole('button', { name: '+ Agregar tarea' }))
    await user.type(screen.getByLabelText('Descripción de T1'), 'Buscar la asistencia')
    await user.type(screen.getByLabelText('Criterio de éxito de T1'), 'Lo logra sin ayuda')
    await user.click(screen.getByRole('button', { name: 'Comenzar ejecución' }))

    expect(screen.getByRole('heading', { name: 'Nueva observación' })).toBeInTheDocument()
  }, 20000)
})

describe('ejecución y análisis con IA', () => {
  it('registra una observación nueva y la agrega a la lista', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('obs')!)

    await user.selectOptions(screen.getByLabelText('Participante'), 'P3')
    await user.selectOptions(screen.getByLabelText('Tarea'), 'T3')
    await user.click(screen.getByLabelText('Sí, sin ayuda'))
    await user.type(screen.getByLabelText('Tiempo (segundos)'), '20')
    await user.type(screen.getByLabelText('Errores'), '0')
    await user.click(screen.getByLabelText('4'))
    await user.type(screen.getByLabelText('Comentario clave'), 'Lo encontró de inmediato')
    await user.click(screen.getByRole('button', { name: 'Guardar observación' }))

    expect(screen.getByRole('heading', { name: 'Observaciones (4)' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Observación P3 · T3' })).toBeInTheDocument()
  })

  it('analiza, acepta y muestra el bloque humano', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => respuestaIA,
    } as unknown as Response)
    montar(estadoDemo('obs')!)

    await user.click(screen.getByRole('button', { name: /P1 · T2/ }))
    await user.click(screen.getByRole('button', { name: 'Analizar con IA' }))

    expect(await screen.findByText('Sugerido por IA')).toBeInTheDocument()
    expect(screen.getByText(respuestaIA.historiaUsuario)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Aceptar' }))
    expect(screen.getByRole('region', { name: 'Aceptado por ti' })).toBeInTheDocument()
  })

  it('permite editar la sugerencia antes de aceptarla', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('ia')!)

    await user.click(screen.getByRole('button', { name: 'Editar' }))
    const historia = screen.getByLabelText('Historia de usuario')
    await user.clear(historia)
    await user.type(historia, 'Como estudiante, quiero mi asistencia arriba, para verla rápido.')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(screen.getByRole('region', { name: 'Editado por ti' })).toBeInTheDocument()
    expect(screen.getByText('Como estudiante, quiero mi asistencia arriba, para verla rápido.')).toBeInTheDocument()
  })

  it('valida la edición: no guarda una historia vacía', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('ia')!)

    await user.click(screen.getByRole('button', { name: 'Editar' }))
    await user.clear(screen.getByLabelText('Historia de usuario'))
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(screen.getByText('Escribe la historia de usuario.')).toBeInTheDocument()
  })

  it('muestra el error de red y permite reintentar', async () => {
    const user = userEvent.setup()
    const espia = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('network'))
    montar(estadoDemo('obs')!)

    await user.click(screen.getByRole('button', { name: /P1 · T1/ }))
    await user.click(screen.getByRole('button', { name: 'Analizar con IA' }))
    expect(await screen.findByText(/No se pudo conectar con el asistente/)).toBeInTheDocument()

    espia.mockResolvedValueOnce({ ok: true, status: 200, json: async () => respuestaIA } as unknown as Response)
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    await waitFor(() => expect(screen.getByText('Sugerido por IA')).toBeInTheDocument())
  })

  it('llama al endpoint correcto con el contrato de la API', async () => {
    const user = userEvent.setup()
    const espia = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => respuestaIA,
    } as unknown as Response)
    montar(estadoDemo('obs')!)

    await user.click(screen.getByRole('button', { name: /P1 · T2/ }))
    await user.click(screen.getByRole('button', { name: 'Analizar con IA' }))
    await screen.findByText('Sugerido por IA')

    const [url, opciones] = espia.mock.calls[0]
    expect(String(url)).toMatch(/\/ai\/analizar-observacion$/)
    expect((opciones as RequestInit).method).toBe('POST')
    expect(JSON.parse((opciones as RequestInit).body as string)).toEqual({
      participanteId: 'P1',
      perfilParticipante: 'Estudiante 3er nivel',
      tareaId: 'T2',
      tareaDescripcion: 'Consultar el porcentaje de asistencia',
      resultado: 'con_ayuda',
      tiempoSegundos: 35,
      numeroErrores: 2,
      satisfaccion: 3,
      comentario: 'No encontró la asistencia a primera vista.',
      problemaDetectado: 'Jerarquía visual débil',
    })
  })

  it('el botón Exportar Sprint Backlog abre el panel de exportación', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('obs')!)
    await user.click(screen.getByRole('button', { name: 'Exportar Sprint Backlog' }))
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })
})
