import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { construirResumenRequest } from '../../services/api'
import { SesionProvider } from '../../state/SesionContext'
import { estadoDemo, estadoVacio, reducer } from '../../state/sesion'
import type { Estado } from '../../state/sesion'
import type { ResumenGuardado, ResumenIA } from '../../types/contrato'
import { ReportePDF } from '../export/ReportePDF'
import { generarMarkdown } from '../export/markdown'

const RESPUESTA: ResumenIA = {
  origen: 'gemini',
  resumen: 'Dos de tres tareas fallaron por el menú y el botón de descarga.',
  categorias: [
    { nombre: 'Navegación y etiquetas', cantidad: 2 },
    { nombre: 'Botones y acciones', cantidad: 1 },
  ],
  prioridades: ['Renombrar el menú', 'Hacer visible el botón de descarga'],
  recomendaciones: ['Usar el vocabulario del usuario en el menú'],
}

const GUARDADO: ResumenGuardado = {
  ...RESPUESTA,
  generadoEn: '2026-11-30T15:00:00.000Z',
  observaciones: 3,
  editado: false,
}

function montar(estado: Estado) {
  return render(
    <SesionProvider inicial={estado} persistir={false}>
      <App />
    </SesionProvider>,
  )
}

function simularApi(respuesta: unknown = RESPUESTA) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValue({
    ok: true,
    status: 200,
    json: async () => respuesta,
  } as unknown as Response)
}

async function abrirDashboard(estado: Estado) {
  const user = userEvent.setup()
  montar(estado)
  await user.click(screen.getByRole('button', { name: 'Dashboard' }))
  return user
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('petición del resumen', () => {
  it('envía las observaciones con la severidad revisada y sin datos personales', () => {
    const { observaciones } = construirResumenRequest(estadoDemo('refinadas')!.sesion)
    expect(observaciones).toHaveLength(3)
    expect(observaciones[0]).toMatchObject({
      participanteId: 'P1',
      tareaId: 'T1',
      tareaDescripcion: 'Encontrar el promedio de notas del semestre',
      resultado: 'si',
      severidad: 'alta',
    })
    expect(Object.keys(observaciones[0])).not.toContain('perfilParticipante')
  })

  it('no manda más de 50 observaciones', () => {
    const sesion = estadoDemo('obs')!.sesion
    const base = sesion.observaciones[0]
    sesion.observaciones = Array.from({ length: 60 }, (_, i) => ({ ...base, id: `o${i}` }))
    expect(construirResumenRequest(sesion).observaciones).toHaveLength(50)
  })
})

describe('estado del resumen', () => {
  it('guarda y descarta el resumen', () => {
    let e = estadoVacio()
    e = reducer(e, { tipo: 'RESUMEN_GUARDAR', resumen: GUARDADO })
    expect(e.sesion.resumenIA).toEqual(GUARDADO)
    e = reducer(e, { tipo: 'RESUMEN_DESCARTAR' })
    expect(e.sesion.resumenIA).toBeUndefined()
  })

  it('reiniciar y cargar el ejemplo no arrastran el resumen anterior', () => {
    const con = reducer(estadoDemo('obs')!, { tipo: 'RESUMEN_GUARDAR', resumen: GUARDADO })
    expect(reducer(con, { tipo: 'REINICIAR' }).sesion.resumenIA).toBeUndefined()
    expect(reducer(con, { tipo: 'CARGAR_EJEMPLO' }).sesion.resumenIA).toBeUndefined()
  })
})

describe('resumen con IA en el dashboard', () => {
  it('no permite generar sin observaciones', async () => {
    await abrirDashboard({ ...estadoVacio(), fase: 'ejecucion' })
    expect(screen.getByRole('button', { name: 'Generar resumen con IA' })).toBeDisabled()
    expect(screen.getByText('Registra al menos una observación.')).toBeInTheDocument()
  })

  it('genera el resumen, lo rotula como sugerido y llama al endpoint correcto', async () => {
    const fetchSpy = simularApi()
    const user = await abrirDashboard(estadoDemo('refinadas')!)
    await user.click(screen.getByRole('button', { name: 'Generar resumen con IA' }))

    expect(await screen.findByText(RESPUESTA.resumen)).toBeInTheDocument()
    expect(String(fetchSpy.mock.calls[0][0])).toMatch(/\/ai\/resumen-evaluacion$/)
    const bloque = screen.getByRole('region', { name: 'Resumen sugerido por IA' })
    expect(bloque).toHaveTextContent('Gemini')
    expect(bloque).toHaveTextContent('Navegación y etiquetas: 2')
    expect(bloque).toHaveTextContent('Renombrar el menú')
    expect(screen.getByRole('button', { name: 'Regenerar resumen' })).toBeInTheDocument()
  })

  it('permite editar el texto y lo rotula como editado', async () => {
    simularApi()
    const user = await abrirDashboard(estadoDemo('refinadas')!)
    await user.click(screen.getByRole('button', { name: 'Generar resumen con IA' }))
    await screen.findByText(RESPUESTA.resumen)

    await user.click(screen.getByRole('button', { name: 'Editar texto' }))
    const campo = screen.getByLabelText('Texto del resumen')
    await user.clear(campo)
    await user.click(screen.getByRole('button', { name: 'Guardar texto' }))
    expect(screen.getByText('Escribe el resumen.')).toBeInTheDocument()

    await user.type(campo, 'Resumen corregido por el equipo')
    await user.click(screen.getByRole('button', { name: 'Guardar texto' }))
    const bloque = screen.getByRole('region', { name: 'Resumen editado por ti' })
    expect(bloque).toHaveTextContent('Resumen corregido por el equipo')
  })

  it('permite descartar el resumen', async () => {
    simularApi()
    const user = await abrirDashboard(estadoDemo('refinadas')!)
    await user.click(screen.getByRole('button', { name: 'Generar resumen con IA' }))
    await screen.findByText(RESPUESTA.resumen)
    await user.click(screen.getByRole('button', { name: 'Descartar resumen' }))
    expect(screen.queryByText(RESPUESTA.resumen)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Generar resumen con IA' })).toBeInTheDocument()
  })

  it('muestra el error y permite reintentar', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('sin red'))
    const user = await abrirDashboard(estadoDemo('refinadas')!)
    await user.click(screen.getByRole('button', { name: 'Generar resumen con IA' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con el asistente')

    fetchSpy.mockResolvedValue({ ok: true, status: 200, json: async () => RESPUESTA } as unknown as Response)
    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect(await screen.findByText(RESPUESTA.resumen)).toBeInTheDocument()
  })

  it('avisa si el resumen quedó desactualizado', async () => {
    const e = estadoDemo('refinadas')!
    e.sesion.resumenIA = { ...GUARDADO, observaciones: 2 }
    await abrirDashboard(e)
    expect(screen.getByRole('note')).toHaveTextContent('Cambió el número de observaciones')
  })

  it('no avisa si el resumen está al día', async () => {
    const e = estadoDemo('refinadas')!
    e.sesion.resumenIA = GUARDADO
    await abrirDashboard(e)
    expect(screen.queryByText(/Cambió el número de observaciones/)).not.toBeInTheDocument()
  })
})

describe('resumen en las exportaciones', () => {
  const AHORA = new Date(2026, 10, 30, 10, 0)

  it('el Markdown lo incluye antes de los hallazgos y lo omite si no existe', () => {
    const sesion = estadoDemo('refinadas')!.sesion
    expect(generarMarkdown(sesion, AHORA)).not.toContain('Resumen asistido por IA')

    const md = generarMarkdown({ ...sesion, resumenIA: GUARDADO }, AHORA)
    expect(md).toContain('## Resumen asistido por IA')
    expect(md).toContain(RESPUESTA.resumen)
    expect(md).toContain('- Navegación y etiquetas: 2')
    expect(md).toContain('1. Renombrar el menú')
    expect(md).toContain('Generado con 3 observaciones')
    expect(md.indexOf('## Resumen asistido por IA')).toBeLessThan(md.indexOf('## Hallazgos'))
  })

  it('indica en el Markdown si el texto fue editado', () => {
    const md = generarMarkdown(
      { ...estadoDemo('refinadas')!.sesion, resumenIA: { ...GUARDADO, editado: true } },
      AHORA,
    )
    expect(md).toContain('Texto editado por el investigador')
  })

  it('el PDF lo incluye solo cuando existe', () => {
    const sesion = estadoDemo('refinadas')!.sesion
    const { rerender } = render(<ReportePDF sesion={sesion} ahora={AHORA} />)
    expect(screen.queryByText(RESPUESTA.resumen)).not.toBeInTheDocument()
    rerender(<ReportePDF sesion={{ ...sesion, resumenIA: GUARDADO }} ahora={AHORA} />)
    expect(screen.getByRole('heading', { name: 'Resumen asistido por IA' })).toBeInTheDocument()
    expect(screen.getByText(RESPUESTA.resumen)).toBeInTheDocument()
  })
})
