import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AppUrl from '../../AppUrl'
import { SesionProvider } from '../../state/SesionContext'
import { estadoVacio } from '../../state/sesion'
import { estadoInicialMatrices } from '../matrices/estado'
import type { EstadoMatrices } from '../matrices/estado'
import { guiaDelPaso, ORDEN } from './PasoSiguiente'

beforeEach(() => localStorage.clear())

function abrir() {
  const user = userEvent.setup()
  render(
    <SesionProvider inicial={estadoVacio()} persistir={false}>
      <AppUrl />
    </SesionProvider>,
  )
  return user
}

async function cargarEjemplo(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByText(/Más formas de analizar/))
  await user.click(screen.getByRole('button', { name: 'Cargar ejemplo de AutoSolución' }))
}

describe('qué hacer en cada paso', () => {
  const vacio: EstadoMatrices = estadoInicialMatrices()

  it('cada pestaña dice qué hacer y la mayoría lleva a la siguiente', () => {
    expect(guiaDelPaso(vacio, 'resumen').boton?.destino).toBe('problemas')
    expect(guiaDelPaso(vacio, 'problemas').boton?.destino).toBe('accesibilidad')
    expect(guiaDelPaso(vacio, 'accesibilidad').boton?.destino).toBe('propuesta')
    expect(guiaDelPaso(vacio, 'trazabilidad').boton?.destino).toBe('exportar')
    expect(guiaDelPaso(vacio, 'exportar').boton).toBeUndefined()
  })

  it('el botón Siguiente nunca se salta una pestaña: sigue el orden del recorrido', () => {
    const conPropuesta: EstadoMatrices = {
      ...vacio,
      propuestas: { '/login': { origen: 'gemini', resumen: 'r', cambios: [], prototipo: { titulo: 't', html: '<p>x</p>' }, generadaEn: 'x' } },
      backlog: [{ codigo: 'H-01', hallazgoId: 'a', origen: 'gemini', historiaUsuario: 'Como…', criteriosAceptacion: [], tareasTecnicas: [], prioridad: 'alta', decision: 'aceptada', generadoEn: 'x' }],
    }
    ORDEN.slice(0, -1).forEach((pestana, i) => {
      expect(guiaDelPaso(conPropuesta, pestana).boton?.destino).toBe(ORDEN[i + 1])
    })
  })

  it('en la propuesta pide generarla y después lleva al backlog', () => {
    expect(guiaDelPaso(vacio, 'propuesta').texto).toContain('Generar propuesta con IA')
    expect(guiaDelPaso(vacio, 'propuesta').boton?.destino).toBe('backlog')
    const conPropuesta: EstadoMatrices = {
      ...vacio,
      propuestas: { '/login': { origen: 'gemini', resumen: 'r', cambios: [], prototipo: { titulo: 't', html: '<p>x</p>' }, generadaEn: '2026-12-02T10:00:00Z' } },
    }
    expect(guiaDelPaso(conPropuesta, 'propuesta').boton?.destino).toBe('backlog')
  })

  it('en el backlog cuenta las historias pendientes y al terminar lleva a exportar', () => {
    expect(guiaDelPaso(vacio, 'backlog').texto).toContain('Generar historias de usuario')
    const item = (decision: 'pendiente' | 'aceptada') => ({
      codigo: 'H-01', hallazgoId: 'a', origen: 'gemini' as const, historiaUsuario: 'Como…', criteriosAceptacion: [], tareasTecnicas: [], prioridad: 'alta' as const, decision, generadoEn: 'x',
    })
    expect(guiaDelPaso({ ...vacio, backlog: [item('pendiente')] }, 'backlog').texto).toContain('faltan 1')
    expect(guiaDelPaso({ ...vacio, backlog: [item('aceptada')] }, 'backlog').boton?.destino).toBe('trazabilidad')
  })
})

describe('pantalla por dirección guiada', () => {
  it('muestra el resumen con lo más urgente y los gráficos, y el siguiente paso', async () => {
    const user = abrir()
    await cargarEjemplo(user)

    expect(await screen.findByRole('heading', { name: 'Lo más urgente' })).toBeInTheDocument()
    expect(screen.getByText('Problemas por gravedad')).toBeInTheDocument()
    expect(screen.getByText('Problemas por heurística')).toBeInTheDocument()
    const siguiente = screen.getByRole('complementary', { name: 'Siguiente paso' })
    expect(siguiente).toHaveTextContent('Qué hacer ahora')

    await user.click(within(siguiente).getByRole('button', { name: 'Siguiente: Problemas' }))
    expect(await screen.findByRole('heading', { name: /Problemas encontrados/ })).toBeInTheDocument()
    expect(screen.getByRole('complementary', { name: 'Siguiente paso' })).toHaveTextContent('Siguiente: Accesibilidad')
    expect(screen.getByRole('complementary', { name: 'Siguiente paso' })).toHaveTextContent('Paso 2 de 7')
  })

  it('el botón Ayuda abre la guía paso a paso y Escape la cierra', async () => {
    const user = abrir()
    await user.click(screen.getByRole('button', { name: 'Ayuda' }))
    const guia = screen.getByRole('dialog', { name: 'Guía paso a paso' })
    expect(within(guia).getByText('Cómo usarla en 4 pasos')).toBeInTheDocument()
    expect(within(guia).getByText('Si algo falla')).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('ofrece el modo manual para probar con personas', () => {
    abrir()
    expect(screen.getByRole('link', { name: 'Probar con personas' })).toHaveAttribute('href', '/?modo=manual')
  })
})
