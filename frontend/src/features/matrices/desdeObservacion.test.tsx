import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { SesionProvider } from '../../state/SesionContext'
import { estadoDemo } from '../../state/sesion'
import type { Observacion } from '../../types/contrato'
import { construirBorrador, sugerirHeuristica } from './desdeObservacion'

beforeEach(() => localStorage.clear())

describe('sugerencia de heurística', () => {
  it.each([
    ['El filtro con icono de borrador no se entiende', 2],
    ['No vio el botón para descargar el reporte', 6],
    ['Una lista grande que daña el diseño del flujo', 8],
    ['La página tarda mucho y no avisa', 1],
    ['No hay ayuda para saber qué hacer', 10],
    ['Los mensajes de error no explican nada', 9],
  ])('"%s" sugiere H%i', (texto, esperada) => {
    expect(sugerirHeuristica(texto)).toBe(esperada)
  })

  it('devuelve null cuando no reconoce el texto', () => {
    expect(sugerirHeuristica('Todo bien')).toBeNull()
  })
})

describe('borrador de hallazgo desde una observación', () => {
  const base: Observacion = {
    id: 'o1',
    participanteId: 'P2',
    tareaId: 'T2',
    resultado: 'con_ayuda',
    tiempoSegundos: 20,
    numeroErrores: 1,
    satisfaccion: 3,
    comentario: 'El filtro con icono de borrador no se entiende',
    estado: 'capturada',
    modificado: false,
    creadaEn: '2026-12-01T10:00:00.000Z',
  }

  it('arma el problema, la evidencia y la heurística sugerida', () => {
    const b = construirBorrador(base, { id: 'T2', descripcion: 'Buscar un vehículo por su placa', criterioExito: '' })
    expect(b.heuristica).toBe(2)
    expect(b.heuristicaSugerida).toBe(true)
    expect(b.problema).toBe('El filtro con icono de borrador no se entiende')
    expect(b.severidad).toBe(2)
    expect(b.pantalla).toBe('T2: Buscar un vehículo por su placa')
    expect(b.evidencia).toContain('Observación P2 · T2: con ayuda, 1 error, satisfacción 3/5')
  })

  it('deduce la severidad del resultado cuando no hay análisis y prefiere el problema detectado', () => {
    expect(construirBorrador({ ...base, resultado: 'no' }).severidad).toBe(3)
    expect(construirBorrador({ ...base, resultado: 'si' }).severidad).toBe(1)
    expect(construirBorrador({ ...base, problemaDetectado: 'Lista enorme de cédulas' }).problema).toBe('Lista enorme de cédulas')
  })
})

describe('Pasar a la matriz heurística', () => {
  it('lleva el problema de la observación al formulario de la matriz', async () => {
    const user = userEvent.setup()
    render(
      <SesionProvider inicial={estadoDemo('ia')!} persistir={false}>
        <App />
      </SesionProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Pasar a la matriz heurística' }))

    expect(screen.getByRole('heading', { name: 'Matrices de evaluación y rediseño' })).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent('Borrador tomado de la observación')
    expect((screen.getByLabelText('Problema encontrado') as HTMLTextAreaElement).value.length).toBeGreaterThan(2)
    expect((screen.getByLabelText('Evidencia (opcional)') as HTMLInputElement).value).toContain('Observación P')
  })
})

describe('Traer los problemas de las observaciones a la matriz', () => {
  it('trae de una vez los problemas con heurística sugerida y no los repite', async () => {
    const user = userEvent.setup()
    render(
      <SesionProvider inicial={estadoDemo('obs')!} persistir={false}>
        <App />
      </SesionProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Matrices y rediseño' }))
    expect(screen.getByText('Problemas encontrados (0)')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^Traer \d+ problemas? de las observaciones$/ }))
    expect(screen.getByRole('status')).toHaveTextContent(/Se trajeron \d+ problemas? a la matriz/)
    expect(screen.queryByText('Problemas encontrados (0)')).not.toBeInTheDocument()
    expect(screen.getByText('No hay problemas pendientes por traer.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Traer \d+/ })).not.toBeInTheDocument()
  })

  it('avisa cuando todavía no hay observaciones', async () => {
    const user = userEvent.setup()
    const vacio = estadoDemo('obs')!
    render(
      <SesionProvider inicial={{ ...vacio, sesion: { ...vacio.sesion, observaciones: [] } }} persistir={false}>
        <App />
      </SesionProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Matrices y rediseño' }))
    expect(screen.getByText('Aún no hay observaciones: regístralas en el módulo Asistente IA.')).toBeInTheDocument()
  })
})
