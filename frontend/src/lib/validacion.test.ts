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
  it('reporta los 4 campos cuando está vacío', () => {
    const e = validarProyecto({ nombre: '', productOwner: '', scrumMaster: '', fechaInicio: '' })
    expect(Object.keys(e).sort()).toEqual(['fechaInicio', 'nombre', 'productOwner', 'scrumMaster'])
  })

  it('acepta un proyecto completo', () => {
    const e = validarProyecto({ nombre: 'Mi proyecto', productOwner: 'Ana', scrumMaster: 'Luis', fechaInicio: '2026-09-26' })
    expect(hayErrores(e)).toBe(false)
  })

  it('rechaza un nombre demasiado corto', () => {
    const e = validarProyecto({ nombre: 'ab', productOwner: 'Ana', scrumMaster: 'Luis', fechaInicio: '2026-09-26' })
    expect(e.nombre).toBe('Escribe el nombre del proyecto (entre 3 y 80 caracteres).')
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
    expect(validarTareas([{ id: 'T1', descripcion: 'abc' }]).porId.T1).toBe(
      'Describe la tarea (entre 5 y 200 caracteres).',
    )
  })

  it('acepta tareas válidas', () => {
    const r = validarTareas([{ id: 'T1', descripcion: 'Encontrar la asistencia' }])
    expect(r.general).toBeUndefined()
    expect(hayErrores(r.porId)).toBe(false)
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
