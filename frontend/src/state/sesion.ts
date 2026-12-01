import type {
  AnalisisEditable,
  AnalisisIA,
  Decision,
  MiembroEquipo,
  Observacion,
  Proyecto,
  ResumenGuardado,
  Sesion,
  TipoDecision,
} from '../types/contrato'

export type Fase = 'configuracion' | 'ejecucion'
export type Paso = 1 | 2 | 3

export interface Estado {
  fase: Fase
  paso: Paso
  sesion: Sesion
  seleccionId: string | null
}

export type DatosObservacion = Pick<
  Observacion,
  | 'participanteId'
  | 'tareaId'
  | 'resultado'
  | 'tiempoSegundos'
  | 'numeroErrores'
  | 'satisfaccion'
  | 'version'
  | 'comentario'
  | 'problemaDetectado'
>

export type Accion =
  | { tipo: 'EDITAR_OBSERVACION'; id: string; datos: DatosObservacion }
  | { tipo: 'ELIMINAR_OBSERVACION'; id: string }
  | { tipo: 'IR_A_PASO'; paso: Paso }
  | { tipo: 'IR_A_FASE'; fase: Fase }
  | { tipo: 'ACTUALIZAR_PROYECTO'; cambios: Partial<Proyecto> }
  | { tipo: 'AGREGAR_PARTICIPANTE' }
  | { tipo: 'ACTUALIZAR_PARTICIPANTE'; id: string; perfil: string }
  | { tipo: 'ELIMINAR_PARTICIPANTE'; id: string }
  | { tipo: 'AGREGAR_TAREA' }
  | { tipo: 'ACTUALIZAR_TAREA'; id: string; descripcion?: string; criterioExito?: string }
  | { tipo: 'ELIMINAR_TAREA'; id: string }
  | { tipo: 'TAREAS_SUGERIDAS_AGREGAR'; tareas: { descripcion: string; criterioExito: string }[] }
  | { tipo: 'AGREGAR_OBSERVACION'; observacion: Observacion }
  | { tipo: 'SELECCIONAR'; id: string | null }
  | { tipo: 'ANALISIS_INICIO'; id: string }
  | { tipo: 'ANALISIS_OK'; id: string; analisis: AnalisisIA }
  | { tipo: 'ANALISIS_ERROR'; id: string; mensaje: string }
  | { tipo: 'ACEPTAR'; id: string; fecha?: string }
  | { tipo: 'GUARDAR_EDICION'; id: string; edicion: AnalisisEditable; fecha?: string }
  | { tipo: 'DESCARTAR_SUGERENCIA'; id: string; fecha?: string }
  | { tipo: 'RESUMEN_GUARDAR'; resumen: ResumenGuardado }
  | { tipo: 'RESUMEN_DESCARTAR' }
  | { tipo: 'CARGAR_EJEMPLO' }
  | { tipo: 'REINICIAR' }

export const CLAVE_ALMACENAMIENTO = 'usabilidad.sesion.v1'

export function sesionVacia(): Sesion {
  return {
    proyecto: { nombre: '', objetivo: '', alcance: '', equipo: rolesIniciales(), fechaInicio: '' },
    participantes: [],
    tareas: [],
    observaciones: [],
  }
}

export function estadoVacio(): Estado {
  return { fase: 'configuracion', paso: 1, sesion: sesionVacia(), seleccionId: null }
}

export function siguienteId(prefijo: string, ids: string[]): string {
  const numeros = ids
    .filter((id) => id.startsWith(prefijo))
    .map((id) => Number(id.slice(prefijo.length)))
    .filter((n) => Number.isInteger(n))
  return `${prefijo}${numeros.length ? Math.max(...numeros) + 1 : 1}`
}

export function copiarEditable(a: AnalisisIA | AnalisisEditable): AnalisisEditable {
  return {
    historiaUsuario: a.historiaUsuario,
    criteriosAceptacion: [...a.criteriosAceptacion],
    tareasTecnicas: [...(a.tareasTecnicas ?? [])],
    severidad: a.severidad,
    prioridad: a.prioridad,
    recomendacion: a.recomendacion,
  }
}

export function esModificado(original: AnalisisIA | undefined, edicion: AnalisisEditable): boolean {
  if (!original) return true
  return (
    original.historiaUsuario !== edicion.historiaUsuario ||
    original.severidad !== edicion.severidad ||
    original.prioridad !== edicion.prioridad ||
    original.recomendacion !== edicion.recomendacion ||
    original.criteriosAceptacion.length !== edicion.criteriosAceptacion.length ||
    original.criteriosAceptacion.some((c, i) => c !== edicion.criteriosAceptacion[i]) ||
    (original.tareasTecnicas ?? []).length !== edicion.tareasTecnicas.length ||
    (original.tareasTecnicas ?? []).some((t, i) => t !== edicion.tareasTecnicas[i])
  )
}

/** Agrega la decisión al historial de la observación; sin fecha no se registra. */
function conDecision(o: Observacion, tipo: TipoDecision, fecha?: string): Decision[] | undefined {
  if (!fecha) return o.decisiones
  return [...(o.decisiones ?? []), { tipo, fecha }]
}

function actualizarObservacion(
  estado: Estado,
  id: string,
  cambiar: (o: Observacion) => Observacion,
): Estado {
  return {
    ...estado,
    sesion: {
      ...estado.sesion,
      observaciones: estado.sesion.observaciones.map((o) => (o.id === id ? cambiar(o) : o)),
    },
  }
}

export function reducer(estado: Estado, accion: Accion): Estado {
  switch (accion.tipo) {
    case 'IR_A_PASO':
      return { ...estado, paso: accion.paso }
    case 'IR_A_FASE':
      return { ...estado, fase: accion.fase }
    case 'ACTUALIZAR_PROYECTO':
      return {
        ...estado,
        sesion: { ...estado.sesion, proyecto: { ...estado.sesion.proyecto, ...accion.cambios } },
      }
    case 'AGREGAR_PARTICIPANTE': {
      const id = siguienteId('P', estado.sesion.participantes.map((p) => p.id))
      return {
        ...estado,
        sesion: {
          ...estado.sesion,
          participantes: [...estado.sesion.participantes, { id, perfil: '' }],
        },
      }
    }
    case 'ACTUALIZAR_PARTICIPANTE':
      return {
        ...estado,
        sesion: {
          ...estado.sesion,
          participantes: estado.sesion.participantes.map((p) =>
            p.id === accion.id ? { ...p, perfil: accion.perfil } : p,
          ),
        },
      }
    case 'ELIMINAR_PARTICIPANTE':
      return {
        ...estado,
        sesion: {
          ...estado.sesion,
          participantes: estado.sesion.participantes.filter((p) => p.id !== accion.id),
        },
      }
    case 'AGREGAR_TAREA': {
      const id = siguienteId('T', estado.sesion.tareas.map((t) => t.id))
      return {
        ...estado,
        sesion: { ...estado.sesion, tareas: [...estado.sesion.tareas, { id, descripcion: '', criterioExito: '' }] },
      }
    }
    case 'TAREAS_SUGERIDAS_AGREGAR': {
      // Las tareas sugeridas por el análisis de una página se suman al plan sin repetir las que ya existen.
      const existentes = estado.sesion.tareas
      const ids = existentes.map((t) => t.id)
      const textos = new Set(existentes.map((t) => t.descripcion.trim().toLowerCase()))
      const nuevas = accion.tareas.flatMap((t) => {
        const clave = t.descripcion.trim().toLowerCase()
        if (clave === '' || textos.has(clave)) return []
        textos.add(clave)
        const id = siguienteId('T', ids)
        ids.push(id)
        return [{ id, descripcion: t.descripcion.trim(), criterioExito: t.criterioExito.trim() }]
      })
      return nuevas.length === 0
        ? estado
        : { ...estado, sesion: { ...estado.sesion, tareas: [...existentes, ...nuevas] } }
    }
    case 'ACTUALIZAR_TAREA':
      return {
        ...estado,
        sesion: {
          ...estado.sesion,
          tareas: estado.sesion.tareas.map((t) =>
            t.id === accion.id
              ? {
                  ...t,
                  descripcion: accion.descripcion ?? t.descripcion,
                  criterioExito: accion.criterioExito ?? t.criterioExito,
                }
              : t,
          ),
        },
      }
    case 'ELIMINAR_TAREA':
      return {
        ...estado,
        sesion: {
          ...estado.sesion,
          tareas: estado.sesion.tareas.filter((t) => t.id !== accion.id),
        },
      }
    case 'AGREGAR_OBSERVACION':
      return {
        ...estado,
        seleccionId: accion.observacion.id,
        sesion: {
          ...estado.sesion,
          observaciones: [...estado.sesion.observaciones, accion.observacion],
        },
      }
    case 'EDITAR_OBSERVACION': {
      const actual = estado.sesion.observaciones.find((o) => o.id === accion.id)
      if (!actual || actual.estado === 'cargando') return estado
      const igual = (Object.keys(accion.datos) as (keyof DatosObservacion)[]).every(
        (campo) => actual[campo] === accion.datos[campo],
      )
      if (igual) return estado
      // Los datos cambiaron: el análisis anterior ya no corresponde y hay que volver a pedirlo.
      return actualizarObservacion(estado, accion.id, (o) => ({
        ...o,
        ...accion.datos,
        estado: 'capturada',
        analisis: undefined,
        analisisEditado: undefined,
        modificado: false,
        errorMensaje: undefined,
      }))
    }
    case 'ELIMINAR_OBSERVACION': {
      const actual = estado.sesion.observaciones.find((o) => o.id === accion.id)
      if (!actual || actual.estado === 'cargando') return estado
      return {
        ...estado,
        seleccionId: estado.seleccionId === accion.id ? null : estado.seleccionId,
        sesion: {
          ...estado.sesion,
          observaciones: estado.sesion.observaciones.filter((o) => o.id !== accion.id),
        },
      }
    }
    case 'SELECCIONAR':
      return { ...estado, seleccionId: accion.id }
    case 'ANALISIS_INICIO':
      return actualizarObservacion(estado, accion.id, (o) => ({
        ...o,
        estado: 'cargando',
        errorMensaje: undefined,
      }))
    case 'ANALISIS_OK':
      return actualizarObservacion(estado, accion.id, (o) => ({
        ...o,
        estado: 'sugerida',
        analisis: accion.analisis,
        analisisEditado: copiarEditable(accion.analisis),
        modificado: false,
        errorMensaje: undefined,
      }))
    case 'ANALISIS_ERROR':
      return actualizarObservacion(estado, accion.id, (o) => ({
        ...o,
        estado: 'error',
        errorMensaje: accion.mensaje,
      }))
    case 'ACEPTAR':
      return actualizarObservacion(estado, accion.id, (o) => ({
        ...o,
        estado: 'editada',
        analisisEditado: o.analisisEditado ?? (o.analisis ? copiarEditable(o.analisis) : undefined),
        decisiones: conDecision(o, 'aceptada', accion.fecha),
      }))
    case 'DESCARTAR_SUGERENCIA': {
      const actual = estado.sesion.observaciones.find((o) => o.id === accion.id)
      if (!actual || actual.estado !== 'sugerida') return estado
      return actualizarObservacion(estado, accion.id, (o) => ({
        ...o,
        estado: 'capturada',
        analisis: undefined,
        analisisEditado: undefined,
        modificado: false,
        errorMensaje: undefined,
        decisiones: conDecision(o, 'descartada', accion.fecha),
      }))
    }
    case 'GUARDAR_EDICION':
      return actualizarObservacion(estado, accion.id, (o) => {
        const modificado = esModificado(o.analisis, accion.edicion)
        return {
          ...o,
          estado: 'editada',
          analisisEditado: copiarEditable(accion.edicion),
          modificado,
          decisiones: conDecision(o, modificado ? 'editada' : 'aceptada', accion.fecha),
        }
      })
    case 'CARGAR_EJEMPLO':
      return { fase: 'ejecucion', paso: 3, sesion: { ...crearEjemplo(), demo: true }, seleccionId: null }
    case 'RESUMEN_GUARDAR':
      return { ...estado, sesion: { ...estado.sesion, resumenIA: accion.resumen } }
    case 'RESUMEN_DESCARTAR':
      return { ...estado, sesion: { ...estado.sesion, resumenIA: undefined } }
    case 'REINICIAR':
      return estadoVacio()
  }
}

export function crearEjemplo(): Sesion {
  const creadaEn = '2026-09-26T10:00:00.000Z'
  return {
    proyecto: {
      nombre: 'Dashboard Estudiantil UTA',
      objetivo: 'Comprobar si el estudiante encuentra sus notas, su asistencia y sus tareas sin ayuda.',
      alcance: 'Pantallas de inicio, notas y asistencia del dashboard estudiantil. No incluye el módulo de pagos.',
      equipo: [{ rol: 'QA / Tester', nombre: 'Equipo HCI' }],
      fechaInicio: '2026-09-26',
    },
    participantes: [
      { id: 'P1', perfil: 'Estudiante 3er nivel' },
      { id: 'P2', perfil: 'Estudiante 5to nivel' },
      { id: 'P3', perfil: 'Docente' },
    ],
    tareas: [
      {
        id: 'T1',
        descripcion: 'Encontrar el promedio de notas del semestre',
        criterioExito: 'Lo encuentra sin ayuda en menos de 30 segundos',
      },
      {
        id: 'T2',
        descripcion: 'Consultar el porcentaje de asistencia',
        criterioExito: 'Lo encuentra sin ayuda en menos de 40 segundos',
      },
      { id: 'T3', descripcion: 'Ver las tareas pendientes', criterioExito: 'Ve la lista sin ayuda y sin errores' },
    ],
    observaciones: [
      {
        id: 'obs-ejemplo-1',
        participanteId: 'P1',
        tareaId: 'T1',
        resultado: 'si',
        tiempoSegundos: 12,
        numeroErrores: 1,
        satisfaccion: 4,
        comentario: 'Dudó entre "Notas" y "Rendimiento" antes de entrar.',
        problemaDetectado: 'El nombre del menú no es claro',
        estado: 'capturada',
        modificado: false,
        creadaEn,
      },
      {
        id: 'obs-ejemplo-2',
        participanteId: 'P1',
        tareaId: 'T2',
        resultado: 'con_ayuda',
        tiempoSegundos: 35,
        numeroErrores: 2,
        satisfaccion: 3,
        comentario: 'No encontró la asistencia a primera vista.',
        problemaDetectado: 'Jerarquía visual débil',
        estado: 'capturada',
        modificado: false,
        creadaEn,
      },
      {
        id: 'obs-ejemplo-3',
        participanteId: 'P2',
        tareaId: 'T1',
        resultado: 'no',
        tiempoSegundos: 60,
        numeroErrores: 3,
        satisfaccion: 1,
        comentario: 'No vio el botón para descargar el reporte.',
        estado: 'capturada',
        modificado: false,
        creadaEn,
      },
    ],
  }
}

const ANALISIS_EJEMPLO_2: AnalisisIA = {
  origen: 'gemini',
  historiaUsuario:
    'Como estudiante, quiero ver mi porcentaje de asistencia en un lugar destacado, para consultarlo sin buscar.',
  criteriosAceptacion: [
    'La tarjeta de asistencia es visible sin hacer scroll',
    'La tarjeta usa un color de alerta cuando la asistencia es menor al 80 %',
  ],
  tareasTecnicas: [
    'Mover la tarjeta de asistencia a la parte superior del dashboard',
    'Aplicar el color de alerta cuando la asistencia sea menor al 80 %',
  ],
  severidad: 'media',
  prioridad: 'media',
  recomendacion: 'Subir la tarjeta de asistencia y aumentar su jerarquía visual.',
}

const ANALISIS_EJEMPLO_1: AnalisisIA = {
  origen: 'gemini',
  historiaUsuario:
    'Como estudiante, quiero un menú con un nombre claro, para encontrar mis calificaciones.',
  criteriosAceptacion: ['El menú describe su contenido', 'Los usuarios lo encuentran al primer intento'],
  tareasTecnicas: ['Renombrar la opción "Rendimiento" del menú principal'],
  severidad: 'media',
  prioridad: 'media',
  recomendacion: 'Renombrar el menú ambiguo.',
}

const ANALISIS_EJEMPLO_3: AnalisisIA = {
  origen: 'mock',
  historiaUsuario:
    'Como usuario, quiero encontrar el botón de descarga del reporte fácilmente, para obtener mi información sin ayuda.',
  criteriosAceptacion: [
    'El botón de descarga es visible sin hacer scroll',
    'El botón usa un contraste de color suficiente frente al fondo',
  ],
  tareasTecnicas: [
    'Ubicar el botón de descarga en la cabecera del dashboard',
    'Agregar una etiqueta accesible al botón de descarga',
  ],
  severidad: 'alta',
  prioridad: 'alta',
  recomendacion: 'Aumentar la jerarquía visual del botón de descarga y ubicarlo en una zona predecible.',
}

export function estadoDemo(nombre: string): Estado | null {
  const base: Estado = { fase: 'ejecucion', paso: 3, sesion: crearEjemplo(), seleccionId: null }
  const [o1, o2, o3] = base.sesion.observaciones
  switch (nombre) {
    case 'config':
      return { ...base, fase: 'configuracion', paso: 1 }
    case 'participantes':
      return { ...base, fase: 'configuracion', paso: 2 }
    case 'obs':
      return { ...base, seleccionId: null }
    case 'ia':
      return {
        ...base,
        seleccionId: o2.id,
        sesion: {
          ...base.sesion,
          observaciones: [
            o1,
            {
              ...o2,
              estado: 'sugerida',
              analisis: ANALISIS_EJEMPLO_2,
              analisisEditado: copiarEditable(ANALISIS_EJEMPLO_2),
            },
            o3,
          ],
        },
      }
    case 'cargando':
      return {
        ...base,
        seleccionId: o2.id,
        sesion: { ...base.sesion, observaciones: [o1, { ...o2, estado: 'cargando' }, o3] },
      }
    case 'editada': {
      const editado: AnalisisEditable = {
        historiaUsuario:
          'Como estudiante, quiero un menú llamado "Notas", para encontrar mis calificaciones al primer intento.',
        criteriosAceptacion: [
          'El menú se llama "Notas"',
          'El 90 % de los usuarios lo encuentra al primer intento',
        ],
        tareasTecnicas: ['Renombrar la opción "Rendimiento" a "Notas" en el menú principal'],
        severidad: 'alta',
        prioridad: 'alta',
        recomendacion: 'Renombrar el menú "Rendimiento" a "Notas".',
      }
      return {
        ...base,
        seleccionId: o1.id,
        sesion: {
          ...base.sesion,
          observaciones: [
            {
              ...o1,
              estado: 'editada',
              analisis: ANALISIS_EJEMPLO_1,
              analisisEditado: editado,
              modificado: true,
            },
            {
              ...o2,
              estado: 'sugerida',
              analisis: ANALISIS_EJEMPLO_2,
              analisisEditado: copiarEditable(ANALISIS_EJEMPLO_2),
            },
            o3,
          ],
        },
      }
    }
    case 'refinadas': {
      const editado1: AnalisisEditable = {
        historiaUsuario:
          'Como estudiante, quiero un menú llamado "Notas", para encontrar mis calificaciones al primer intento.',
        criteriosAceptacion: [
          'El menú se llama "Notas"',
          'El 90 % de los usuarios lo encuentra al primer intento',
        ],
        tareasTecnicas: ['Renombrar la opción "Rendimiento" a "Notas" en el menú principal'],
        severidad: 'alta',
        prioridad: 'alta',
        recomendacion: 'Renombrar el menú "Rendimiento" a "Notas".',
      }
      return {
        ...base,
        seleccionId: o1.id,
        sesion: {
          ...base.sesion,
          observaciones: [
            { ...o1, estado: 'editada', analisis: ANALISIS_EJEMPLO_1, analisisEditado: editado1, modificado: true },
            {
              ...o2,
              estado: 'editada',
              analisis: ANALISIS_EJEMPLO_2,
              analisisEditado: copiarEditable(ANALISIS_EJEMPLO_2),
              modificado: false,
            },
            {
              ...o3,
              estado: 'editada',
              analisis: ANALISIS_EJEMPLO_3,
              analisisEditado: copiarEditable(ANALISIS_EJEMPLO_3),
              modificado: false,
            },
          ],
        },
      }
    }
    default:
      return null
  }
}

/** Roles que se ofrecen al crear un plan; cada equipo los puede cambiar, agregar o quitar. */
export function rolesIniciales(): MiembroEquipo[] {
  return [
    { rol: 'QA / Tester', nombre: '' },
    { rol: 'Desarrollador Front', nombre: '' },
    { rol: 'Desarrollador Back', nombre: '' },
  ]
}

/** Sesiones guardadas antes de existir el equipo traían Product Owner y Scrum Master: se conservan como roles. */
function equipoGuardado(proyecto: Proyecto): MiembroEquipo[] {
  if (Array.isArray(proyecto.equipo)) return proyecto.equipo
  const antiguo = proyecto as unknown as { productOwner?: string; scrumMaster?: string }
  const heredados: MiembroEquipo[] = []
  if (antiguo.productOwner?.trim()) heredados.push({ rol: 'Product Owner', nombre: antiguo.productOwner })
  if (antiguo.scrumMaster?.trim()) heredados.push({ rol: 'Scrum Master', nombre: antiguo.scrumMaster })
  return heredados.length > 0 ? heredados : rolesIniciales()
}

export function cargarGuardado(): Estado | null {
  try {
    const crudo = localStorage.getItem(CLAVE_ALMACENAMIENTO)
    if (!crudo) return null
    const valor = JSON.parse(crudo) as Partial<Estado>
    const valido =
      (valor.fase === 'configuracion' || valor.fase === 'ejecucion') &&
      [1, 2, 3].includes(valor.paso as number) &&
      Array.isArray(valor.sesion?.observaciones) &&
      Array.isArray(valor.sesion?.participantes) &&
      Array.isArray(valor.sesion?.tareas) &&
      typeof valor.sesion?.proyecto?.nombre === 'string'
    if (!valido) return null
    const crudoEstado = valor as Estado
    // Sesiones guardadas antes de existir el objetivo, el alcance y el criterio de éxito.
    const estado: Estado = {
      ...crudoEstado,
      sesion: {
        ...crudoEstado.sesion,
        proyecto: {
          ...crudoEstado.sesion.proyecto,
          objetivo: crudoEstado.sesion.proyecto.objetivo ?? '',
          alcance: crudoEstado.sesion.proyecto.alcance ?? '',
          equipo: equipoGuardado(crudoEstado.sesion.proyecto),
        },
        tareas: crudoEstado.sesion.tareas.map((t) => ({ ...t, criterioExito: t.criterioExito ?? '' })),
      },
    }
    // Sesiones guardadas antes de existir la marca: se reconocen por los ids del ejemplo.
    const esEjemplo = estado.sesion.observaciones.some((o) => o.id.startsWith('obs-ejemplo'))
    return esEjemplo && estado.sesion.demo === undefined
      ? { ...estado, sesion: { ...estado.sesion, demo: true } }
      : estado
  } catch {
    return null
  }
}

export function guardarEstado(estado: Estado): void {
  try {
    localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(estado))
  } catch {
    // almacenamiento no disponible: la sesión sigue funcionando en memoria
  }
}

export function estadoInicial(busqueda: string): { estado: Estado; demo: boolean } {
  const demo = new URLSearchParams(busqueda).get('demo')
  if (demo) {
    const estadoDemoCargado = estadoDemo(demo)
    if (estadoDemoCargado) return { estado: estadoDemoCargado, demo: true }
  }
  return { estado: cargarGuardado() ?? estadoVacio(), demo: false }
}
