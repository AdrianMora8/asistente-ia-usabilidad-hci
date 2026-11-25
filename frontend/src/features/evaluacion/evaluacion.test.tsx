import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { SesionProvider } from '../../state/SesionContext'
import { estadoVacio } from '../../state/sesion'
import {
  CLAVE_SUS,
  cargarSus,
  interpretarSus,
  ITEMS_SUS,
  puntajeSus,
  respuestasValidas,
  resumenPorVersion,
} from './sus'
import type { RespuestaSus } from './sus'

const MEJOR = [5, 1, 5, 1, 5, 1, 5, 1, 5, 1]
const PEOR = [1, 5, 1, 5, 1, 5, 1, 5, 1, 5]

function respuesta(version: 'inicial' | 'final', respuestas: number[], id = crypto.randomUUID()): RespuestaSus {
  return { id, participante: 'P', version, respuestas, creadaEn: '2026-11-26T10:00:00.000Z' }
}

describe('puntaje SUS', () => {
  it('tiene los 10 ítems estándar', () => {
    expect(ITEMS_SUS).toHaveLength(10)
  })

  it('da 100 a la mejor combinación y 0 a la peor', () => {
    expect(puntajeSus(MEJOR)).toBe(100)
    expect(puntajeSus(PEOR)).toBe(0)
  })

  it('da 50 cuando todo es neutro (3)', () => {
    expect(puntajeSus(Array(10).fill(3))).toBe(50)
  })

  it('calcula un caso intermedio a mano', () => {
    // Impares: (4-1)+(4-1)+(3-1)+(5-1)+(4-1)=15 · Pares: (5-2)+(5-1)+(5-2)+(5-2)+(5-1)=17 → 32 × 2.5
    expect(puntajeSus([4, 2, 4, 1, 3, 2, 5, 2, 4, 1])).toBe(80)
  })

  it('rechaza respuestas incompletas o fuera de rango', () => {
    expect(respuestasValidas([1, 2, 3])).toBe(false)
    expect(respuestasValidas([...MEJOR.slice(0, 9), 6])).toBe(false)
    expect(respuestasValidas([...MEJOR.slice(0, 9), 2.5])).toBe(false)
    expect(() => puntajeSus([1, 2, 3])).toThrow()
  })

  it('interpreta el puntaje según el promedio de referencia de 68', () => {
    expect(interpretarSus(90)).toBe('Excelente')
    expect(interpretarSus(70)).toBe('Buena (sobre el promedio de 68)')
    expect(interpretarSus(55)).toBe('Regular (bajo el promedio de 68)')
    expect(interpretarSus(30)).toBe('Deficiente')
  })

  it('promedia por versión y devuelve nulo si no hay datos', () => {
    const [inicial, final] = resumenPorVersion([
      respuesta('inicial', PEOR),
      respuesta('inicial', Array(10).fill(3)),
      respuesta('final', MEJOR),
    ])
    expect(inicial).toMatchObject({ participantes: 2, promedio: 25 })
    expect(final).toMatchObject({ participantes: 1, promedio: 100 })
    expect(resumenPorVersion([])[0].promedio).toBeNull()
  })

  it('descarta datos guardados dañados o inválidos', () => {
    localStorage.setItem(CLAVE_SUS, '{no es json')
    expect(cargarSus()).toEqual([])
    localStorage.setItem(CLAVE_SUS, JSON.stringify([respuesta('final', MEJOR), { id: 'x', respuestas: [1] }]))
    expect(cargarSus()).toHaveLength(1)
    localStorage.clear()
  })
})

describe('módulo Evaluación SUS en la aplicación', () => {
  beforeEach(() => localStorage.clear())

  async function abrir() {
    const user = userEvent.setup()
    render(
      <SesionProvider inicial={estadoVacio()} persistir={false}>
        <App />
      </SesionProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Evaluación SUS' }))
    return user
  }

  async function responderTodo(user: ReturnType<typeof userEvent.setup>, valores: number[]) {
    for (let i = 0; i < valores.length; i++) {
      const grupo = screen.getByRole('group', { name: new RegExp(`^${i + 1}\\. `) })
      await user.click(within(grupo).getByLabelText(String(valores[i])))
    }
  }

  it('empieza sin datos inventados', async () => {
    await abrir()
    expect(screen.getByText('Aún no hay cuestionarios registrados.')).toBeInTheDocument()
    expect(screen.getAllByText('Sin datos').length).toBeGreaterThan(0)
  })

  it('exige participante y los 10 ítems antes de guardar', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Guardar cuestionario' }))
    expect(screen.getByText('Escribe el nombre o código del participante.')).toBeInTheDocument()
    expect(screen.getAllByText('Responde este ítem.')).toHaveLength(10)
    expect(screen.getByText('Faltan 10 de 10 ítems.')).toBeInTheDocument()
  })

  it('guarda un cuestionario, calcula el puntaje y compara versiones', async () => {
    const user = await abrir()
    await user.type(screen.getByLabelText('Participante (nombre o código)'), 'Ana')
    await user.selectOptions(screen.getByLabelText('Versión evaluada'), 'inicial')
    await responderTodo(user, PEOR)
    await user.click(screen.getByRole('button', { name: 'Guardar cuestionario' }))

    await user.type(screen.getByLabelText('Participante (nombre o código)'), 'Luis')
    await user.selectOptions(screen.getByLabelText('Versión evaluada'), 'final')
    await responderTodo(user, MEJOR)
    await user.click(screen.getByRole('button', { name: 'Guardar cuestionario' }))

    const tabla = screen.getByRole('table')
    expect(within(tabla).getAllByRole('row')).toHaveLength(3)
    expect(screen.getByText('+100 puntos')).toBeInTheDocument()
    expect(within(tabla).getByText('Excelente')).toBeInTheDocument()
    expect(within(tabla).getByText('Deficiente')).toBeInTheDocument()
  })
})
