import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../../App'
import { SesionProvider } from '../../state/SesionContext'
import { estadoDemo } from '../../state/sesion'
import type { Estado } from '../../state/sesion'
import type { Observacion, VersionEvaluada } from '../../types/contrato'
import { descargarArchivo } from '../export/descargas'
import {
  advertencias,
  CLAVE_COMPARACION,
  cargarContexto,
  CONTEXTO_VACIO,
  filasComparacion,
  generarMarkdownComparacion,
  mediana,
  metricasPorVersion,
  promedio,
  versionDe,
} from './metricasVersion'
import type { RespuestaSus } from './sus'

vi.mock('../export/descargas', () => ({ descargarArchivo: vi.fn(), generarPdf: vi.fn() }))

const BASE = estadoDemo('obs')!.sesion.observaciones[0]

function obs(
  version: VersionEvaluada | undefined,
  participanteId: string,
  resultado: Observacion['resultado'],
  tiempoSegundos: number,
  numeroErrores: number,
  satisfaccion?: number,
): Observacion {
  return {
    ...BASE,
    id: `${version}-${participanteId}-${tiempoSegundos}`,
    version,
    participanteId,
    resultado,
    tiempoSegundos,
    numeroErrores,
    satisfaccion,
  }
}

const OBSERVACIONES: Observacion[] = [
  obs('inicial', 'P1', 'no', 60, 3, 2),
  obs('inicial', 'P2', 'con_ayuda', 30, 2, 3),
  obs('inicial', 'P3', 'si', 12, 0, 5),
  obs('final', 'P1', 'si', 10, 0, 4),
  obs('final', 'P2', 'si', 20, 1, 5),
]

const sus = (version: VersionEvaluada, respuestas: number[]): RespuestaSus => ({
  id: `${version}-${respuestas[0]}`,
  participante: 'X',
  version,
  respuestas,
  creadaEn: '2026-11-30T10:00:00.000Z',
})
const MEJOR = [5, 1, 5, 1, 5, 1, 5, 1, 5, 1]
const PEOR = [1, 5, 1, 5, 1, 5, 1, 5, 1, 5]

describe('estadísticos', () => {
  it('calcula el promedio y la mediana', () => {
    expect(promedio([])).toBeNull()
    expect(promedio([1, 2, 4], 1)).toBe(2.3)
    expect(mediana([])).toBeNull()
    expect(mediana([5, 1, 3])).toBe(3)
    expect(mediana([1, 2, 3, 10])).toBe(2.5)
  })
})

describe('métricas por versión', () => {
  const [inicial, final] = metricasPorVersion(OBSERVACIONES, [sus('inicial', PEOR), sus('final', MEJOR), sus('final', PEOR)])

  it('resume la versión inicial', () => {
    expect(inicial).toMatchObject({
      observaciones: 3,
      participantes: 3,
      tasaExito: 33,
      tiempoPromedio: 34,
      tiempoMediana: 30,
      erroresPorTarea: 1.67,
      satisfaccionPromedio: 3.3,
      susPromedio: 0,
      susParticipantes: 1,
    })
  })

  it('resume la versión final', () => {
    expect(final).toMatchObject({
      observaciones: 2,
      participantes: 2,
      tasaExito: 100,
      tiempoPromedio: 15,
      tiempoMediana: 15,
      erroresPorTarea: 0.5,
      satisfaccionPromedio: 4.5,
      susPromedio: 50,
      susParticipantes: 2,
    })
  })

  it('cuenta como final las observaciones sin versión', () => {
    expect(versionDe({ ...BASE, version: undefined })).toBe('final')
    const [, f] = metricasPorVersion([obs(undefined, 'P1', 'si', 5, 0)], [])
    expect(f.observaciones).toBe(1)
  })

  it('no inventa valores cuando no hay datos', () => {
    const [i] = metricasPorVersion([], [])
    expect(i).toMatchObject({ observaciones: 0, tasaExito: null, tiempoPromedio: null, susPromedio: null })
  })

  it('no cuenta "con ayuda" como éxito', () => {
    const [i] = metricasPorVersion([obs('inicial', 'P1', 'con_ayuda', 5, 0)], [])
    expect(i.tasaExito).toBe(0)
  })
})

describe('tabla de comparación', () => {
  const metricas = metricasPorVersion(OBSERVACIONES, [sus('inicial', PEOR), sus('final', MEJOR)])
  const fila = (nombre: string) => filasComparacion(metricas).find((f) => f.indicador.startsWith(nombre))!

  it('muestra los valores de cada versión y su diferencia con signo', () => {
    expect(fila('Tasa de éxito')).toMatchObject({ inicial: '33 %', final: '100 %', diferencia: '+67 pts' })
    expect(fila('Tiempo promedio')).toMatchObject({ inicial: '34 s', final: '15 s', diferencia: '-19 s' })
    expect(fila('Errores por tarea')).toMatchObject({ diferencia: '-1.17' })
    expect(fila('Puntaje SUS')).toMatchObject({ inicial: '0 (n=1)', final: '100 (n=1)', diferencia: '+100 pts' })
  })

  it('usa un guion cuando falta algún dato', () => {
    const vacia = filasComparacion(metricasPorVersion([obs('final', 'P1', 'si', 5, 0)], []))
    expect(vacia.find((f) => f.indicador.startsWith('Tasa'))).toMatchObject({ inicial: '—', diferencia: '—' })
  })

  it('advierte sobre muestras pequeñas y datos faltantes', () => {
    const avisos = advertencias(metricas)
    expect(avisos).toContain('La versión final tiene solo 2 participantes: la muestra es muy pequeña.')
    expect(avisos.some((a) => a.includes('inicial') && a.includes('SUS'))).toBe(false)
    expect(advertencias(metricasPorVersion([], []))).toEqual(
      expect.arrayContaining(['Aún no hay observaciones de la versión inicial.', 'No hay cuestionarios SUS de la versión final.']),
    )
  })
})

describe('Markdown de la comparación', () => {
  const metricas = metricasPorVersion(OBSERVACIONES, [])
  const AHORA = new Date(2026, 10, 30, 10, 0)

  it('incluye métricas, contexto, correcciones y notas', () => {
    const md = generarMarkdownComparacion(
      metricas,
      {
        condiciones: 'Mismas tareas en el laboratorio',
        limitaciones: 'Muestra pequeña',
        correcciones: [{ id: '1', hallazgo: 'Botón | oculto', correccion: 'Se movió a la cabecera', evidencia: '' }],
      },
      AHORA,
    )
    expect(md).toContain('| Tasa de éxito (sin ayuda) | 33 % | 100 % | +67 pts |')
    expect(md).toContain('Mismas tareas en el laboratorio')
    expect(md).toContain('| Botón \\| oculto | Se movió a la cabecera | — |')
    expect(md).toContain('no demuestra por sí sola')
    expect(md).not.toContain('Datos de demostración')
  })

  it('marca los datos de demostración y los campos sin registrar', () => {
    const md = generarMarkdownComparacion(metricas, CONTEXTO_VACIO, AHORA, true)
    expect(md).toContain('> **Datos de demostración:**')
    expect(md).toContain('_No registrado._')
    expect(md).toContain('_No se registraron correcciones._')
  })
})

describe('persistencia del contexto', () => {
  afterEach(() => localStorage.clear())

  it('ignora datos guardados dañados', () => {
    localStorage.setItem(CLAVE_COMPARACION, '{no es json')
    expect(cargarContexto()).toEqual(CONTEXTO_VACIO)
    localStorage.setItem(CLAVE_COMPARACION, JSON.stringify({ condiciones: 1 }))
    expect(cargarContexto()).toEqual(CONTEXTO_VACIO)
  })
})

describe('pantalla de comparación', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.mocked(descargarArchivo).mockClear()
  })

  function estadoConVersiones(): Estado {
    const e = estadoDemo('refinadas')!
    e.sesion.observaciones = OBSERVACIONES
    return e
  }

  async function abrir() {
    const user = userEvent.setup()
    render(
      <SesionProvider inicial={estadoConVersiones()} persistir={false}>
        <App />
      </SesionProvider>,
    )
    await user.click(screen.getByRole('button', { name: 'Evaluación SUS' }))
    await user.click(screen.getByRole('button', { name: 'Comparación inicial / final' }))
    return user
  }

  it('muestra la tabla con los datos de las observaciones', async () => {
    await abrir()
    const tabla = screen.getAllByRole('table')[0]
    const exito = within(tabla).getByRole('row', { name: /Tasa de éxito/ })
    expect(exito).toHaveTextContent('33 %')
    expect(exito).toHaveTextContent('100 %')
    expect(exito).toHaveTextContent('+67 pts')
    expect(screen.getByRole('note', { name: 'Advertencias sobre la muestra' })).toBeInTheDocument()
  })

  it('vuelve al cuestionario SUS', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Cuestionario SUS' }))
    expect(screen.getByRole('heading', { name: 'Nuevo cuestionario SUS' })).toBeInTheDocument()
  })

  it('guarda el contexto escrito', async () => {
    const user = await abrir()
    await user.type(screen.getByLabelText('Limitaciones'), 'Solo compañeros de curso')
    expect(JSON.parse(localStorage.getItem(CLAVE_COMPARACION)!).limitaciones).toBe('Solo compañeros de curso')
  })

  it('valida, agrega y quita una corrección', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Agregar corrección' }))
    expect(screen.getByText('Describe el hallazgo.')).toBeInTheDocument()
    expect(screen.getByText('Describe la corrección.')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Hallazgo'), 'Menú confuso')
    await user.type(screen.getByLabelText('Corrección realizada'), 'Renombrado a Notas')
    await user.type(screen.getByLabelText('Evidencia (opcional)'), 'PR 12')
    await user.click(screen.getByRole('button', { name: 'Agregar corrección' }))
    expect(screen.getByRole('row', { name: /Menú confuso/ })).toHaveTextContent('PR 12')

    await user.click(screen.getByRole('button', { name: 'Quitar la corrección de Menú confuso' }))
    expect(screen.getByText('Aún no hay correcciones registradas.')).toBeInTheDocument()
  })

  it('descarga la comparación en Markdown', async () => {
    const user = await abrir()
    await user.click(screen.getByRole('button', { name: 'Descargar comparación (.md)' }))
    expect(descargarArchivo).toHaveBeenCalledOnce()
    const [nombre, contenido] = vi.mocked(descargarArchivo).mock.calls[0]
    expect(nombre).toMatch(/^comparacion-inicial-final-\d{4}-\d{2}-\d{2}\.md$/)
    expect(contenido).toContain('| Tasa de éxito (sin ayuda) | 33 % | 100 % | +67 pts |')
  })
})

describe('versión evaluada en las observaciones', () => {
  function montar(estado: Estado) {
    return render(
      <SesionProvider inicial={estado} persistir={false}>
        <App />
      </SesionProvider>,
    )
  }

  async function registrar(user: ReturnType<typeof userEvent.setup>, comentario: string) {
    await user.selectOptions(screen.getByLabelText('Participante'), 'P3')
    await user.selectOptions(screen.getByLabelText('Tarea'), 'T3')
    await user.click(screen.getByLabelText('Sí, sin ayuda'))
    await user.type(screen.getByLabelText('Tiempo (segundos)'), '20')
    await user.type(screen.getByLabelText('Errores'), '0')
    await user.click(screen.getByLabelText('4'))
    await user.type(screen.getByLabelText('Comentario clave'), comentario)
    await user.click(screen.getByRole('button', { name: 'Guardar observación' }))
  }

  it('la versión inicial es la predeterminada y la elegida se recuerda entre observaciones', async () => {
    const user = userEvent.setup()
    montar(estadoDemo('obs')!)
    expect(screen.getByLabelText('Versión del sistema evaluada')).toHaveValue('inicial')

    await user.selectOptions(screen.getByLabelText('Versión del sistema evaluada'), 'final')
    await registrar(user, 'Observación en la versión final')
    expect(screen.getByText('Versión final')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '+ Nueva observación' }))
    expect(screen.getByLabelText('Versión del sistema evaluada')).toHaveValue('final')
  })

  it('editar una observación antigua sin cambios no descarta su análisis', async () => {
    const user = userEvent.setup()
    const confirmar = vi.spyOn(window, 'confirm')
    montar(estadoDemo('ia')!)
    await user.click(screen.getByRole('button', { name: 'Editar observación' }))
    expect(screen.getByLabelText('Versión del sistema evaluada')).toHaveValue('final')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(confirmar).not.toHaveBeenCalled()
    expect(screen.getByText('Sugerido por IA')).toBeInTheDocument()
    confirmar.mockRestore()
  })
})
