import { hayErrores, validarObservacion, validarParticipantes, validarProyecto, validarTareas } from './validacion'
import type { FormularioObservacion } from './validacion'

const formValido: FormularioObservacion = {
  participanteId: 'P1',
  tareaId: 'T1',
  resultado: 'si',
  tiempoSegundos: '12',
  numeroErrores: '0',
  satisfaccion: '4',
  version: 'final',
  comentario: 'Todo bien',
  problemaDetectado: '',
}

describe('validación del proyecto', () => {
  const completo = {
    nombre: 'Mi proyecto',
    objetivo: 'Comprobar si se encuentra la asistencia',
    alcance: 'Pantallas de inicio y asistencia',
    equipo: [{ rol: 'QA / Tester', nombre: 'Ana' }],
    fechaInicio: '2026-09-26',
  }

  it('reporta los 5 campos cuando está vacío', () => {
    const e = validarProyecto({ nombre: '', objetivo: '', alcance: '', equipo: [{ rol: '', nombre: '' }], fechaInicio: '' })
    expect(Object.keys(e).sort()).toEqual(['alcance', 'equipo', 'fechaInicio', 'nombre', 'objetivo'])
  })

  it('ignora las filas sin nombre y exige rol a quien tiene nombre', () => {
    expect(validarProyecto({ ...completo, equipo: [...completo.equipo, { rol: 'Desarrollador Front', nombre: '' }] }).equipo).toBeUndefined()
    const sinRol = validarProyecto({ ...completo, equipo: [...completo.equipo, { rol: '', nombre: 'Luis' }] })
    expect(sinRol.equipo).toBe('Escribe el rol de cada persona que agregaste.')
    expect(validarProyecto({ ...completo, equipo: [] }).equipo).toBe('Agrega al menos un integrante con su rol y su nombre.')
  })

  it('acepta un proyecto completo', () => {
    expect(hayErrores(validarProyecto(completo))).toBe(false)
  })

  it('rechaza un nombre demasiado corto', () => {
    const e = validarProyecto({ ...completo, nombre: 'ab' })
    expect(e.nombre).toBe('Escribe el nombre del proyecto (entre 3 y 80 caracteres).')
  })

  it('exige un objetivo y un alcance con suficiente detalle', () => {
    const e = validarProyecto({ ...completo, objetivo: 'corto', alcance: '   ' })
    expect(e.objetivo).toBe('Describe el objetivo de la evaluación (entre 10 y 300 caracteres).')
    expect(e.alcance).toBe('Indica el alcance: qué se evalúa y qué no (entre 10 y 300 caracteres).')
    expect(validarProyecto({ ...completo, objetivo: 'x'.repeat(301) }).objetivo).toBeDefined()
  })

  it('trata como vacíos el objetivo y el alcance de sesiones antiguas', () => {
    const antiguo = { nombre: 'Mi proyecto', equipo: [{ rol: 'QA / Tester', nombre: 'Ana' }], fechaInicio: '2026-09-26' } as never
    const e = validarProyecto(antiguo)
    expect(e.objetivo).toBeDefined()
    expect(e.alcance).toBeDefined()
  })
})

describe('validación de participantes y tareas', () => {
  it('exige al menos un participante', () => {
    expect(validarParticipantes([]).general).toBe('Agrega al menos un participante.')
  })

  it('marca al participante sin perfil', () => {
    const r = validarParticipantes([{ id: 'P1', perfil: '  ' }])
    expect(r.porId.P1).toBe('Describe el perfil del participante.')
  })

  it('exige al menos una tarea', () => {
    expect(validarTareas([]).general).toBe('Agrega al menos una tarea.')
  })

  it('marca la tarea con descripción corta', () => {
    expect(validarTareas([{ id: 'T1', descripcion: 'abc', criterioExito: 'Sin ayuda' }]).porId.T1).toBe(
      'Describe la tarea (entre 5 y 200 caracteres).',
    )
  })

  it('exige el criterio de éxito de cada tarea', () => {
    const r = validarTareas([
      { id: 'T1', descripcion: 'Encontrar la asistencia', criterioExito: '' },
      { id: 'T2', descripcion: 'Ver las tareas pendientes', criterioExito: 'Sin ayuda en 30 s' },
    ])
    expect(r.criterios.T1).toBe('Define cuándo se considera lograda la tarea (entre 5 y 200 caracteres).')
    expect(r.criterios.T2).toBeUndefined()
  })

  it('acepta tareas válidas', () => {
    const r = validarTareas([{ id: 'T1', descripcion: 'Encontrar la asistencia', criterioExito: 'Lo logra sin ayuda' }])
    expect(r.general).toBeUndefined()
    expect(hayErrores(r.porId)).toBe(false)
    expect(hayErrores(r.criterios)).toBe(false)
  })
})

describe('validación de la observación', () => {
  it('reporta los 7 campos obligatorios vacíos', () => {
    const e = validarObservacion({
      participanteId: '',
      tareaId: '',
      resultado: '',
      tiempoSegundos: '',
      numeroErrores: '',
      satisfaccion: '',
      version: 'final',
      comentario: '',
      problemaDetectado: '',
    })
    expect(Object.keys(e).sort()).toEqual([
      'comentario',
      'numeroErrores',
      'participanteId',
      'resultado',
      'satisfaccion',
      'tareaId',
      'tiempoSegundos',
    ])
  })

  it('acepta una observación válida', () => {
    expect(hayErrores(validarObservacion(formValido))).toBe(false)
  })

  it('rechaza tiempos fuera de rango o con decimales', () => {
    expect(validarObservacion({ ...formValido, tiempoSegundos: '3601' }).tiempoSegundos).toBeDefined()
    expect(validarObservacion({ ...formValido, tiempoSegundos: '1.5' }).tiempoSegundos).toBeDefined()
    expect(validarObservacion({ ...formValido, numeroErrores: '101' }).numeroErrores).toBeDefined()
  })

  it('exige una satisfacción entera entre 1 y 5', () => {
    for (const malo of ['0', '6', '2.5', 'a']) {
      expect(validarObservacion({ ...formValido, satisfaccion: malo }).satisfaccion).toBe(
        'Selecciona la satisfacción del participante (1 a 5).',
      )
    }
    for (const bueno of ['1', '3', '5']) {
      expect(validarObservacion({ ...formValido, satisfaccion: bueno }).satisfaccion).toBeUndefined()
    }
  })

  it('rechaza un comentario demasiado corto', () => {
    expect(validarObservacion({ ...formValido, comentario: 'ab' }).comentario).toBe(
      'Escribe un comentario de al menos 3 caracteres.',
    )
  })
})
