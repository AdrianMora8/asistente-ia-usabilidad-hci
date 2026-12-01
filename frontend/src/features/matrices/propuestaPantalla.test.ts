import type { Observacion, Tarea } from '../../types/contrato'
import { PREGUNTAS_RECORRIDO } from './datos'
import { construirPeticionPropuesta, estadoInicialMatrices, pantallasConProblemas } from './estado'
import type { EstadoMatrices } from './estado'

const tareas: Tarea[] = [
  { id: 'T1', descripcion: 'Iniciar sesión', criterioExito: '' },
  { id: 'T2', descripcion: 'Buscar un vehículo por su placa', criterioExito: '' },
]

function obs(tareaId: string, comentario: string): Observacion {
  return {
    id: `o-${tareaId}`,
    participanteId: 'P1',
    tareaId,
    resultado: 'con_ayuda',
    tiempoSegundos: 20,
    numeroErrores: 1,
    comentario,
    estado: 'capturada',
    modificado: false,
    creadaEn: '2026-12-01T10:00:00.000Z',
  }
}

const estado: EstadoMatrices = {
  ...estadoInicialMatrices(),
  heuristica: [
    { id: 'a', heuristica: 1, pantalla: 'T1: Iniciar sesión', problema: 'Se ve apagado', severidad: 1, evidencia: '', mejora: '' },
    { id: 'b', heuristica: 2, pantalla: 'T2: Buscar un vehículo por su placa', problema: 'El ícono no se entiende', severidad: 2, evidencia: '', mejora: '' },
    { id: 'c', heuristica: 6, pantalla: 'T2: Buscar un vehículo por su placa', problema: 'No ve el botón', severidad: 3, evidencia: '', mejora: '' },
  ],
}
const observaciones = [obs('T1', 'Se ve apagado'), obs('T2', 'El ícono no se entiende')]

describe('propuesta de interfaz de una sola pantalla', () => {
  it('ordena las pantallas por gravedad para ofrecer la más grave primero', () => {
    expect(pantallasConProblemas(estado)).toEqual(['T2: Buscar un vehículo por su placa', 'T1: Iniciar sesión'])
  })

  it('sin pantalla elegida mantiene todo lo evaluado', () => {
    const p = construirPeticionPropuesta(estado, observaciones, tareas, PREGUNTAS_RECORRIDO)
    expect(p.pantalla).toBeUndefined()
    expect(p.hallazgos).toHaveLength(3)
    expect(p.tareas).toHaveLength(2)
  })

  it('con una pantalla elegida no mezcla los problemas de otra', () => {
    const p = construirPeticionPropuesta(estado, observaciones, tareas, PREGUNTAS_RECORRIDO, {
      pantalla: 'T2: Buscar un vehículo por su placa',
      descripcionPantalla: '  Menú lateral y tabla de vehículos  ',
    })
    expect(p.pantalla).toBe('T2: Buscar un vehículo por su placa')
    expect(p.descripcionPantalla).toBe('Menú lateral y tabla de vehículos')
    expect(p.hallazgos.map((h) => h.problema)).toEqual(['El ícono no se entiende', 'No ve el botón'])
    expect(p.tareas.map((t) => t.tarea)).toEqual(['Buscar un vehículo por su placa'])
  })
})
