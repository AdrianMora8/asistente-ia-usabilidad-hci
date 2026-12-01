import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { SesionProvider } from '../state/SesionContext'
import { estadoDemo, reducer } from '../state/sesion'
import type { DatosObservacion, Estado } from '../state/sesion'

function montar(estado: Estado) {
  return render(
    <SesionProvider inicial={estado} persistir={false}>
      <App />
    </SesionProvider>,
  )
}

function datosDe(estado: Estado, indice: number): DatosObservacion {
  const o = estado.sesion.observaciones[indice]
  return {
    participanteId: o.participanteId,
    tareaId: o.tareaId,
    resultado: o.resultado,
    tiempoSegundos: o.tiempoSegundos,
    numeroErrores: o.numeroErrores,
    satisfaccion: o.satisfaccion,
    comentario: o.comentario,
    problemaDetectado: o.problemaDetectado,
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('reducer: editar y eliminar observaciones', () => {
  it('elimina una observación y limpia la selección si era la seleccionada', () => {
    const e = estadoDemo('ia')!
    const id = e.seleccionId!
    const despues = reducer(e, { tipo: 'ELIMINAR_OBSERVACION', id })
    expect(despues.sesion.observaciones).toHaveLength(2)
    expect(despues.sesion.observaciones.some((o) => o.id === id)).toBe(false)
    expect(despues.seleccionId).toBeNull()
  })

  it('mantiene la selección al eliminar otra observación', () => {
    const e = estadoDemo('ia')!
    const otra = e.sesion.observaciones.find((o) => o.id !== e.seleccionId)!
    expect(reducer(e, { tipo: 'ELIMINAR_OBSERVACION', id: otra.id }).seleccionId).toBe(e.seleccionId)
  })

  it('no elimina ni edita una observación que se está analizando', () => {
    const e = estadoDemo('cargando')!
    expect(reducer(e, { tipo: 'ELIMINAR_OBSERVACION', id: e.seleccionId! })).toBe(e)
    const datos = { ...datosDe(e, 1), comentario: 'otro texto' }
    expect(reducer(e, { tipo: 'EDITAR_OBSERVACION', id: e.seleccionId!, datos })).toBe(e)
  })

  it('ignora ids que no existen', () => {
    const e = estadoDemo('obs')!
    expect(reducer(e, { tipo: 'ELIMINAR_OBSERVACION', id: 'no-existe' })).toBe(e)
  })

  it('edita los datos y descarta el análisis anterior', () => {
    const e = estadoDemo('ia')!
    const id = e.seleccionId!
    const datos = { ...datosDe(e, 1), comentario: 'Texto corregido', numeroErrores: 5 }
    const o = reducer(e, { tipo: 'EDITAR_OBSERVACION', id, datos }).sesion.observaciones.find((x) => x.id === id)!
    expect(o).toMatchObject({ comentario: 'Texto corregido', numeroErrores: 5, estado: 'capturada', modificado: false })
    expect(o.analisis).toBeUndefined()
    expect(o.analisisEditado).toBeUndefined()
  })

  it('conserva el análisis si los datos no cambian', () => {
    const e = estadoDemo('ia')!
    const despues = reducer(e, { tipo: 'EDITAR_OBSERVACION', id: e.seleccionId!, datos: datosDe(e, 1) })
    expect(despues).toBe(e)
  })
})

describe('interfaz: editar y eliminar observaciones', () => {
  it('edita una observación sin analizar y muestra los datos nuevos', async () => {
    const user = userEvent.setup()
    const e = estadoDemo('obs')!
    montar({ ...e, seleccionId: e.sesion.observaciones[0].id })

    await user.click(screen.getByRole('button', { name: 'Editar observación' }))
    expect(screen.getByRole('heading', { name: 'Editar observación P1 · T1' })).toBeInTheDocument()
    const comentario = screen.getByLabelText('Comentario clave')
    await user.clear(comentario)
    await user.type(comentario, 'Comentario corregido por el equipo')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    // Se actualiza tanto la lista como el detalle.
    expect(screen.getAllByText(/Comentario corregido por el equipo/)).toHaveLength(2)
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Observación P1 · T1' })).toHaveFocus())
  })

  it('valida los datos al editar', async () => {
    const user = userEvent.setup()
    const e = estadoDemo('obs')!
    montar({ ...e, seleccionId: e.sesion.observaciones[0].id })
    await user.click(screen.getByRole('button', { name: 'Editar observación' }))
    await user.clear(screen.getByLabelText('Tiempo (segundos)'))
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(screen.getByText('Ingresa el tiempo en segundos (0 a 3600).')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Editar observación P1 · T1' })).toBeInTheDocument()
  })

  it('cancelar la edición vuelve al detalle sin cambios', async () => {
    const user = userEvent.setup()
    const e = estadoDemo('obs')!
    montar({ ...e, seleccionId: e.sesion.observaciones[0].id })
    await user.click(screen.getByRole('button', { name: 'Editar observación' }))
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(screen.getByRole('heading', { name: 'Observación P1 · T1' })).toBeInTheDocument()
  })

  it('pide confirmación antes de descartar un análisis y respeta el "no"', async () => {
    const user = userEvent.setup()
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(false)
    montar(estadoDemo('ia')!)

    await user.click(screen.getByRole('button', { name: 'Editar observación' }))
    const comentario = screen.getByLabelText('Comentario clave')
    await user.clear(comentario)
    await user.type(comentario, 'Otro comentario distinto')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(confirmar).toHaveBeenCalledOnce()
    expect(screen.getByRole('heading', { name: 'Editar observación P1 · T2' })).toBeInTheDocument()

    confirmar.mockReturnValue(true)
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(screen.getByRole('button', { name: 'Analizar con IA' })).toBeInTheDocument()
    expect(screen.queryByText('Sugerido por IA')).not.toBeInTheDocument()
  })

  it('elimina una observación tras confirmar y vuelve al formulario nuevo', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const e = estadoDemo('obs')!
    montar({ ...e, seleccionId: e.sesion.observaciones[0].id })

    await user.click(screen.getByRole('button', { name: 'Eliminar observación' }))
    expect(screen.getByRole('heading', { name: 'Observaciones (2)' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Nueva observación' })).toBeInTheDocument()
  })

  it('no elimina si se cancela la confirmación', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const e = estadoDemo('obs')!
    montar({ ...e, seleccionId: e.sesion.observaciones[0].id })
    await user.click(screen.getByRole('button', { name: 'Eliminar observación' }))
    expect(screen.getByRole('heading', { name: 'Observaciones (3)' })).toBeInTheDocument()
  })

  it('oculta editar y eliminar mientras la IA analiza la observación', () => {
    montar(estadoDemo('cargando')!)
    expect(screen.queryByRole('button', { name: 'Editar observación' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Eliminar observación' })).not.toBeInTheDocument()
  })
})
