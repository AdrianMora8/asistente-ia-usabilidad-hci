import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App'
import { resumenDecisiones } from '../features/dashboard/metricas'
import { generarMarkdown } from '../features/export/markdown'
import { textoDecisiones } from '../features/export/formato'
import { SesionProvider } from '../state/SesionContext'
import { estadoDemo, reducer } from '../state/sesion'
import type { Estado } from '../state/sesion'
import type { Decision } from '../types/contrato'

const FECHA = '2026-11-30T14:30:00.000Z'
const FECHA_2 = '2026-11-30T15:00:00.000Z'

function montar(estado: Estado) {
  return render(
    <SesionProvider inicial={estado} persistir={false}>
      <App />
    </SesionProvider>,
  )
}

const observacion = (e: Estado, id: string) => e.sesion.observaciones.find((o) => o.id === id)!

describe('reducer: decisiones sobre las sugerencias de la IA', () => {
  it('descartar devuelve la observación a "sin analizar" y registra la decisión', () => {
    const e = estadoDemo('ia')!
    const id = e.seleccionId!
    const o = observacion(reducer(e, { tipo: 'DESCARTAR_SUGERENCIA', id, fecha: FECHA }), id)
    expect(o.estado).toBe('capturada')
    expect(o.analisis).toBeUndefined()
    expect(o.analisisEditado).toBeUndefined()
    expect(o.decisiones).toEqual([{ tipo: 'descartada', fecha: FECHA }])
  })

  it('solo se puede descartar una sugerencia pendiente de revisar', () => {
    for (const nombre of ['obs', 'cargando', 'editada']) {
      const e = estadoDemo(nombre)!
      const id = nombre === 'obs' ? e.sesion.observaciones[0].id : e.seleccionId!
      expect(reducer(e, { tipo: 'DESCARTAR_SUGERENCIA', id, fecha: FECHA })).toBe(e)
    }
  })

  it('aceptar registra la decisión cuando se informa la fecha', () => {
    const e = estadoDemo('ia')!
    const id = e.seleccionId!
    expect(observacion(reducer(e, { tipo: 'ACEPTAR', id, fecha: FECHA }), id).decisiones).toEqual([
      { tipo: 'aceptada', fecha: FECHA },
    ])
    expect(observacion(reducer(e, { tipo: 'ACEPTAR', id }), id).decisiones).toBeUndefined()
  })

  it('guardar una edición registra "editada" si hubo cambios y "aceptada" si no', () => {
    const e = estadoDemo('ia')!
    const id = e.seleccionId!
    const original = observacion(e, id).analisisEditado!
    const cambiada = reducer(e, {
      tipo: 'GUARDAR_EDICION',
      id,
      edicion: { ...original, recomendacion: 'Otra recomendación' },
      fecha: FECHA,
    })
    expect(observacion(cambiada, id).decisiones).toEqual([{ tipo: 'editada', fecha: FECHA }])

    const igual = reducer(e, { tipo: 'GUARDAR_EDICION', id, edicion: original, fecha: FECHA })
    expect(observacion(igual, id).decisiones).toEqual([{ tipo: 'aceptada', fecha: FECHA }])
  })

  it('conserva el historial al volver a analizar una observación descartada', () => {
    let e = estadoDemo('ia')!
    const id = e.seleccionId!
    e = reducer(e, { tipo: 'DESCARTAR_SUGERENCIA', id, fecha: FECHA })
    e = reducer(e, { tipo: 'ANALISIS_INICIO', id })
    e = reducer(e, { tipo: 'ANALISIS_OK', id, analisis: estadoDemo('ia')!.sesion.observaciones[1].analisis! })
    e = reducer(e, { tipo: 'ACEPTAR', id, fecha: FECHA_2 })
    expect(observacion(e, id).decisiones?.map((d) => d.tipo)).toEqual(['descartada', 'aceptada'])
  })
})

describe('interfaz: descartar y registrar decisiones', () => {
  it('descarta la sugerencia, anuncia el cambio y permite volver a analizar', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('ia')!)
    await user.click(screen.getByRole('button', { name: 'Descartar' }))

    expect(screen.queryByText('Sugerido por IA')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Analizar con IA' })).toBeInTheDocument()
    expect(screen.getByText('Sugerencia descartada. Puedes volver a analizar la observación.')).toBeInTheDocument()
    const historial = screen.getByRole('region', { name: 'Decisiones sobre la IA' })
    expect(within(historial).getByText(/^Descartada · /)).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Observación P1 · T2' })).toHaveFocus())
  })

  it('registra la aceptación en el historial', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('ia')!)
    await user.click(screen.getByRole('button', { name: 'Aceptar' }))
    const historial = screen.getByRole('region', { name: 'Decisiones sobre la IA' })
    expect(within(historial).getByText(/^Aceptada · /)).toBeInTheDocument()
  })

  it('no muestra historial mientras no haya decisiones', () => {
    montar(estadoDemo('ia')!)
    expect(screen.queryByRole('region', { name: 'Decisiones sobre la IA' })).not.toBeInTheDocument()
  })
})

describe('decisiones en el dashboard y en las exportaciones', () => {
  const decisiones: Decision[] = [
    { tipo: 'descartada', fecha: FECHA },
    { tipo: 'editada', fecha: FECHA_2 },
  ]

  function conDecisiones(): Estado {
    const e = estadoDemo('refinadas')!
    e.sesion.observaciones[0] = { ...e.sesion.observaciones[0], decisiones }
    e.sesion.observaciones[1] = {
      ...e.sesion.observaciones[1],
      decisiones: [{ tipo: 'aceptada', fecha: FECHA }],
    }
    return e
  }

  it('cuenta las decisiones por tipo', () => {
    expect(resumenDecisiones(conDecisiones().sesion)).toEqual({ aceptada: 1, editada: 1, descartada: 1 })
    expect(resumenDecisiones(estadoDemo('obs')!.sesion)).toEqual({ aceptada: 0, editada: 0, descartada: 0 })
  })

  it('el dashboard muestra el resumen de decisiones', async () => {
    const user = userEvent.setup()
    montar(conDecisiones())
    await user.click(screen.getByRole('button', { name: 'Dashboard' }))
    expect(screen.getByRole('heading', { name: 'Decisiones sobre las sugerencias de la IA' })).toBeInTheDocument()
    expect(screen.getAllByText('1 (33 %)').length).toBeGreaterThanOrEqual(3)
  })

  it('el dashboard indica cuando aún no hay decisiones', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('refinadas')!)
    await user.click(screen.getByRole('button', { name: 'Dashboard' }))
    expect(screen.getByText('Aún no hay decisiones registradas.')).toBeInTheDocument()
  })

  it('el Markdown incluye las decisiones solo en los hallazgos que las tienen', () => {
    const md = generarMarkdown(conDecisiones().sesion, new Date(2026, 10, 30, 10, 0))
    expect(md).toContain(`- **Decisiones:** ${textoDecisiones(decisiones)}`)
    expect(md.match(/\*\*Decisiones:\*\*/g)).toHaveLength(2)
    expect(md).toContain('Descartada (')
  })
})
