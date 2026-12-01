import { estadoInicial, estadoVacio, reducer, siguienteId, CLAVE_ALMACENAMIENTO } from './sesion'
import type { Estado } from './sesion'
import type { AnalisisIA } from '../types/contrato'

const analisis: AnalisisIA = {
  origen: 'gemini',
  historiaUsuario: 'Como usuario, quiero X, para Y.',
  criteriosAceptacion: ['Criterio 1', 'Criterio 2'],
  tareasTecnicas: ['Tarea técnica 1'],
  severidad: 'media',
  prioridad: 'media',
  recomendacion: 'Mejorar X.',
}

function conEjemplo(): Estado {
  return reducer(estadoVacio(), { tipo: 'CARGAR_EJEMPLO' })
}

describe('reducer de la sesión', () => {
  it('agrega participantes con ids P1, P2', () => {
    let e = reducer(estadoVacio(), { tipo: 'AGREGAR_PARTICIPANTE' })
    e = reducer(e, { tipo: 'AGREGAR_PARTICIPANTE' })
    expect(e.sesion.participantes.map((p) => p.id)).toEqual(['P1', 'P2'])
  })

  it('siguienteId respeta los huecos', () => {
    expect(siguienteId('P', ['P1', 'P3'])).toBe('P4')
    expect(siguienteId('T', [])).toBe('T1')
  })

  it('agrega, actualiza y elimina tareas', () => {
    let e = reducer(estadoVacio(), { tipo: 'AGREGAR_TAREA' })
    e = reducer(e, { tipo: 'ACTUALIZAR_TAREA', id: 'T1', descripcion: 'Buscar la asistencia' })
    e = reducer(e, { tipo: 'ACTUALIZAR_TAREA', id: 'T1', criterioExito: 'Lo logra sin ayuda' })
    expect(e.sesion.tareas[0]).toEqual({
      id: 'T1',
      descripcion: 'Buscar la asistencia',
      criterioExito: 'Lo logra sin ayuda',
    })
    e = reducer(e, { tipo: 'ELIMINAR_TAREA', id: 'T1' })
    expect(e.sesion.tareas).toHaveLength(0)
  })

  it('elimina participantes', () => {
    let e = reducer(estadoVacio(), { tipo: 'AGREGAR_PARTICIPANTE' })
    e = reducer(e, { tipo: 'ELIMINAR_PARTICIPANTE', id: 'P1' })
    expect(e.sesion.participantes).toHaveLength(0)
  })

  it('CARGAR_EJEMPLO pasa a ejecución con 3 observaciones', () => {
    const e = conEjemplo()
    expect(e.fase).toBe('ejecucion')
    expect(e.sesion.observaciones).toHaveLength(3)
  })

  it('ANALISIS_INICIO marca la observación como cargando', () => {
    const e = reducer(conEjemplo(), { tipo: 'ANALISIS_INICIO', id: 'obs-ejemplo-1' })
    expect(e.sesion.observaciones[0].estado).toBe('cargando')
  })

  it('ANALISIS_OK guarda el análisis y una copia editable', () => {
    const e = reducer(conEjemplo(), { tipo: 'ANALISIS_OK', id: 'obs-ejemplo-1', analisis })
    const o = e.sesion.observaciones[0]
    expect(o.estado).toBe('sugerida')
    expect(o.analisis).toEqual(analisis)
    expect(o.analisisEditado?.historiaUsuario).toBe(analisis.historiaUsuario)
    expect(o.modificado).toBe(false)
  })

  it('ANALISIS_ERROR guarda el mensaje', () => {
    const e = reducer(conEjemplo(), { tipo: 'ANALISIS_ERROR', id: 'obs-ejemplo-1', mensaje: 'Falló' })
    expect(e.sesion.observaciones[0].estado).toBe('error')
    expect(e.sesion.observaciones[0].errorMensaje).toBe('Falló')
  })

  it('ACEPTAR deja la observación editada sin marcarla como modificada', () => {
    let e = reducer(conEjemplo(), { tipo: 'ANALISIS_OK', id: 'obs-ejemplo-1', analisis })
    e = reducer(e, { tipo: 'ACEPTAR', id: 'obs-ejemplo-1' })
    expect(e.sesion.observaciones[0].estado).toBe('editada')
    expect(e.sesion.observaciones[0].modificado).toBe(false)
  })

  it('GUARDAR_EDICION con cambios marca modificado', () => {
    let e = reducer(conEjemplo(), { tipo: 'ANALISIS_OK', id: 'obs-ejemplo-1', analisis })
    e = reducer(e, {
      tipo: 'GUARDAR_EDICION',
      id: 'obs-ejemplo-1',
      edicion: { ...analisis, historiaUsuario: 'Como usuario, quiero Z, para W.' },
    })
    expect(e.sesion.observaciones[0].estado).toBe('editada')
    expect(e.sesion.observaciones[0].modificado).toBe(true)
  })

  it('GUARDAR_EDICION sin cambios no marca modificado', () => {
    let e = reducer(conEjemplo(), { tipo: 'ANALISIS_OK', id: 'obs-ejemplo-1', analisis })
    e = reducer(e, { tipo: 'GUARDAR_EDICION', id: 'obs-ejemplo-1', edicion: { ...analisis } })
    expect(e.sesion.observaciones[0].modificado).toBe(false)
  })

  it('REINICIAR vuelve al estado vacío', () => {
    expect(reducer(conEjemplo(), { tipo: 'REINICIAR' })).toEqual(estadoVacio())
  })
})

describe('estado inicial', () => {
  beforeEach(() => localStorage.clear())

  it('demo=ia carga una observación sugerida y seleccionada', () => {
    const { estado, demo } = estadoInicial('?demo=ia')
    expect(demo).toBe(true)
    const seleccionada = estado.sesion.observaciones.find((o) => o.id === estado.seleccionId)
    expect(seleccionada?.estado).toBe('sugerida')
  })

  it('sin demo ni datos guardados devuelve el estado vacío', () => {
    const { estado, demo } = estadoInicial('')
    expect(demo).toBe(false)
    expect(estado).toEqual(estadoVacio())
  })

  it('recupera la sesión guardada en localStorage', () => {
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(conEjemplo()))
    expect(estadoInicial('').estado.sesion.proyecto.nombre).toBe('Dashboard Estudiantil UTA')
  })

  it('ignora datos guardados corruptos', () => {
    localStorage.setItem(CLAVE_ALMACENAMIENTO, '{no es json')
    expect(estadoInicial('').estado).toEqual(estadoVacio())
  })
})
