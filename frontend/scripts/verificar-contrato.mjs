const base = (process.argv[2] ?? process.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')
const NIVELES = ['alta', 'media', 'baja']
const CLAVES = ['criteriosAceptacion', 'historiaUsuario', 'origen', 'prioridad', 'recomendacion', 'severidad', 'tareasTecnicas']

const valido = {
  participanteId: 'P1',
  perfilParticipante: 'Estudiante 3er nivel',
  tareaId: 'T2',
  tareaDescripcion: 'Consultar el porcentaje de asistencia',
  resultado: 'con_ayuda',
  tiempoSegundos: 35,
  numeroErrores: 2,
  satisfaccion: 3,
  comentario: 'No encontró la asistencia a primera vista',
  problemaDetectado: 'Jerarquía visual débil',
}

async function llamar(ruta, cuerpo) {
  const respuesta = await fetch(`${base}${ruta}`, {
    method: cuerpo ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  })
  let json = null
  try {
    json = await respuesta.json()
  } catch {
    json = null
  }
  return { status: respuesta.status, json }
}

function afirmar(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje)
}

function validarAnalisis(a) {
  afirmar(JSON.stringify(Object.keys(a).sort()) === JSON.stringify(CLAVES), `claves inesperadas: ${Object.keys(a).sort().join(', ')}`)
  afirmar(['gemini', 'mock'].includes(a.origen), `origen inválido: ${a.origen}`)
  afirmar(typeof a.historiaUsuario === 'string' && a.historiaUsuario.trim() !== '', 'historiaUsuario vacía')
  afirmar(Array.isArray(a.criteriosAceptacion) && a.criteriosAceptacion.length >= 1 && a.criteriosAceptacion.length <= 5, 'criteriosAceptacion debe tener entre 1 y 5 elementos')
  afirmar(a.criteriosAceptacion.every((c) => typeof c === 'string' && c.trim() !== ''), 'criterio vacío')
  afirmar(Array.isArray(a.tareasTecnicas) && a.tareasTecnicas.length >= 1 && a.tareasTecnicas.length <= 5, 'tareasTecnicas debe tener entre 1 y 5 elementos')
  afirmar(a.tareasTecnicas.every((t) => typeof t === 'string' && t.trim() !== ''), 'tarea técnica vacía')
  afirmar(NIVELES.includes(a.severidad), `severidad inválida: ${a.severidad}`)
  afirmar(NIVELES.includes(a.prioridad), `prioridad inválida: ${a.prioridad}`)
  afirmar(typeof a.recomendacion === 'string' && a.recomendacion.trim() !== '', 'recomendacion vacía')
}

const casos = [
  ['GET /health responde ok', async () => {
    const r = await llamar('/health')
    afirmar(r.status === 200 && r.json?.status === 'ok', `status ${r.status}`)
  }],
  ['POST válido cumple el contrato', async () => {
    const r = await llamar('/ai/analizar-observacion', valido)
    afirmar(r.status === 200, `status ${r.status}`)
    validarAnalisis(r.json)
  }],
  ['POST sin campos opcionales cumple el contrato', async () => {
    const { perfilParticipante: _, tareaDescripcion: __, problemaDetectado: ___, ...minimo } = valido
    const r = await llamar('/ai/analizar-observacion', minimo)
    afirmar(r.status === 200, `status ${r.status}`)
    validarAnalisis(r.json)
  }],
  ['resultado "no" nunca produce severidad baja', async () => {
    const r = await llamar('/ai/analizar-observacion', { ...valido, resultado: 'no', numeroErrores: 3 })
    afirmar(r.status === 200, `status ${r.status}`)
    validarAnalisis(r.json)
    afirmar(r.json.severidad !== 'baja', 'severidad baja con resultado "no"')
  }],
  ['sin comentario responde 400', async () => {
    const { comentario, ...sin } = valido
    void comentario
    const r = await llamar('/ai/analizar-observacion', sin)
    afirmar(r.status === 400, `status ${r.status}`)
  }],
  ['resultado inválido responde 400', async () => {
    const r = await llamar('/ai/analizar-observacion', { ...valido, resultado: 'quizas' })
    afirmar(r.status === 400, `status ${r.status}`)
  }],
  ['propiedad desconocida responde 400', async () => {
    const r = await llamar('/ai/analizar-observacion', { ...valido, extra: 1 })
    afirmar(r.status === 400, `status ${r.status}`)
  }],
]

let fallos = 0
console.log(`Verificando el contrato contra ${base}\n`)
for (const [nombre, prueba] of casos) {
  try {
    await prueba()
    console.log(`  ✓ ${nombre}`)
  } catch (error) {
    fallos += 1
    console.log(`  ✗ ${nombre} — ${error.message}`)
  }
}
console.log(`\n${casos.length - fallos} de ${casos.length} verificaciones correctas`)
process.exit(fallos === 0 ? 0 : 1)