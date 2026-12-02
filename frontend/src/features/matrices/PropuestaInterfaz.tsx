import { useEffect, useMemo, useRef, useState } from 'react'
import { Boton, BotonIcono, Campo, Spinner } from '../../components/ui'
import type { Observacion } from '../../types/contrato'
import { MAX_CAPTURAS, motivoInvalido, reducirImagen } from '../../lib/capturas'
import type { Captura } from '../../lib/capturas'
import { ErrorApi, proponerInterfaz } from '../../services/api'
import { useSesion } from '../../state/useSesion'
import { descargarArchivo } from '../export/descargas'
import { formatearFechaHora } from '../export/formato'
import { describirPantalla, pantallaPorEtiqueta } from './analisis'
import { PREGUNTAS_RECORRIDO } from './datos'
import { construirPeticionPropuesta, hayAlgoQueProponer, pantallasConProblemas } from './estado'
import type { AccionMatrices, EstadoMatrices, PropuestaGuardada } from './estado'
import { documentoPrototipo, nombreArchivoPrototipo } from './prototipo'

interface Props {
  estado: EstadoMatrices
  dispatch: (accion: AccionMatrices) => void
}

type Vista = 'escritorio' | 'movil'

const SIN_OBSERVACIONES: Observacion[] = []

export function PropuestaInterfaz({ estado, dispatch }: Props) {
  const { estado: sesionEstado } = useSesion()
  const { tareas } = sesionEstado.sesion
  // Las observaciones de ejemplo no son resultados reales: no se mezclan con la evaluación.
  const esDemo = sesionEstado.sesion.demo === true
  const observaciones = esDemo ? SIN_OBSERVACIONES : sesionEstado.sesion.observaciones
  const [carga, setCarga] = useState<'reposo' | 'cargando' | 'error'>('reposo')
  const [mensaje, setMensaje] = useState('')
  const [progreso, setProgreso] = useState('')
  const [aviso, setAviso] = useState('')
  const [vista, setVista] = useState<Vista>('escritorio')
  const [pantallaElegida, setPantallaElegida] = useState('')
  // Lo que la persona escribió en «Cómo es hoy esa pantalla»; mientras no escriba nada se usa lo que midió el análisis.
  const [descripciones, setDescripciones] = useState<Record<string, string>>({})
  const marco = useRef<HTMLIFrameElement>(null)
  // Capturas de cómo es hoy cada pantalla: la IA las ve para que el prototipo se parezca a la pantalla real.
  const [capturas, setCapturas] = useState<Record<string, Captura[]>>({})
  const [errorCaptura, setErrorCaptura] = useState('')
  const [leyendo, setLeyendo] = useState(false)

  // La propuesta rediseña UNA pantalla: por defecto la que tiene los problemas más graves.
  const pantallas = useMemo(() => pantallasConProblemas(estado), [estado])
  const pantalla = pantallas.includes(pantallaElegida) ? pantallaElegida : (pantallas[0] ?? '')
  const analizadas = estado.pantallas ?? []

  const descripcionDe = (nombre: string) => {
    const editada = descripciones[nombre]
    if (editada !== undefined) return editada
    const analizada = analizadas.find((p) => p.nombre === nombre)
    return analizada ? describirPantalla(analizada.instantanea) : ''
  }
  const descripcion = descripcionDe(pantalla)

  function peticionDe(nombre: string) {
    const base = construirPeticionPropuesta(estado, observaciones, tareas, PREGUNTAS_RECORRIDO, {
      pantalla: nombre || undefined,
      descripcionPantalla: descripcionDe(nombre),
    })
    const lista = capturas[nombre] ?? []
    return lista.length > 0 ? { ...base, capturas: lista.map((c) => ({ mime: c.mime, datos: c.datos })) } : base
  }

  const capturasActuales = capturas[pantalla] ?? []

  async function agregarCapturas(archivos: File[]) {
    setErrorCaptura('')
    const disponibles = MAX_CAPTURAS - capturasActuales.length
    if (disponibles <= 0) {
      setErrorCaptura(`Ya hay ${MAX_CAPTURAS} capturas. Quita una para agregar otra.`)
      return
    }
    const aceptadas: File[] = []
    for (const f of archivos.slice(0, disponibles)) {
      const motivo = motivoInvalido(f)
      if (motivo) {
        setErrorCaptura(motivo)
        continue
      }
      aceptadas.push(f)
    }
    if (archivos.length > disponibles) setErrorCaptura(`Solo caben ${MAX_CAPTURAS} capturas por pantalla.`)
    if (aceptadas.length === 0) return
    setLeyendo(true)
    try {
      const nuevas = await Promise.all(aceptadas.map((f) => reducirImagen(f)))
      setCapturas((c) => ({ ...c, [pantalla]: [...(c[pantalla] ?? []), ...nuevas] }))
    } catch (e) {
      setErrorCaptura(e instanceof Error ? e.message : 'No se pudo leer la captura.')
    } finally {
      setLeyendo(false)
    }
  }

  // Permite pegar una captura (Ctrl + V) sin pasar por el selector de archivos.
  function alPegar(e: React.ClipboardEvent) {
    const imagenes = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/'))
    if (imagenes.length === 0) return
    e.preventDefault()
    void agregarCapturas(imagenes)
  }

  const peticion = peticionDe(pantalla)
  const puedeGenerar = hayAlgoQueProponer(peticion)
  // Las propuestas guardadas antes de elegir pantalla (sin nombre) se siguen mostrando.
  const propuesta: PropuestaGuardada | undefined =
    (pantalla ? estado.propuestas?.[pantalla] : undefined) ?? (estado.propuesta && !estado.propuesta.pantalla ? estado.propuesta : undefined)
  // La vista previa es navegable cuando hay varias pantallas analizadas: el menú de la propuesta lleva a la de cada pantalla.
  const navegable = analizadas.length > 1

  async function pedir(nombre: string) {
    const r = await proponerInterfaz(peticionDe(nombre))
    dispatch({
      tipo: 'PROPUESTA_GUARDAR',
      propuesta: { ...r, pantalla: nombre || undefined, generadaEn: new Date().toISOString() },
    })
  }

  async function generar(nombre = pantalla) {
    setCarga('cargando')
    setAviso('')
    setProgreso('')
    try {
      await pedir(nombre)
      setCarga('reposo')
    } catch (error) {
      setMensaje(error instanceof ErrorApi ? error.message : 'Ocurrió un error inesperado. Inténtalo de nuevo.')
      setCarga('error')
    }
  }

  async function generarTodas() {
    setCarga('cargando')
    setAviso('')
    const fallidas: string[] = []
    for (const [i, nombre] of pantallas.entries()) {
      setProgreso(`Generando la pantalla ${i + 1} de ${pantallas.length}: ${nombre}…`)
      try {
        await pedir(nombre)
      } catch {
        fallidas.push(nombre)
      }
    }
    setProgreso('')
    if (fallidas.length === pantallas.length) {
      setMensaje('No se pudo generar ninguna propuesta. Revisa que el backend esté encendido e inténtalo de nuevo.')
      setCarga('error')
      return
    }
    setCarga('reposo')
    setAviso(
      fallidas.length === 0
        ? `Se generaron las ${pantallas.length} propuestas. Elige la pantalla para verlas.`
        : `Se generaron ${pantallas.length - fallidas.length} de ${pantallas.length} propuestas. Fallaron: ${fallidas.join(', ')}.`,
    )
  }

  // El menú de la propuesta avisa qué opción se pulsó: se muestra la propuesta de esa pantalla (y se genera si falta).
  const irA = useRef<(etiqueta: string) => void>(() => undefined)
  function irAEtiqueta(etiqueta: string) {
    const destino = pantallaPorEtiqueta(analizadas, etiqueta)
    if (!destino) {
      setAviso(`«${etiqueta}» no corresponde a ninguna pantalla analizada.`)
      return
    }
    if (!pantallas.includes(destino)) {
      setAviso(`La pantalla ${destino} no tiene problemas registrados: no hay nada que rediseñar en ella.`)
      return
    }
    setAviso('')
    setPantallaElegida(destino)
    if (!estado.propuestas?.[destino]) void generar(destino)
  }
  // El oyente de mensajes se registra una sola vez y siempre llama a la versión más reciente de la función.
  useEffect(() => {
    irA.current = irAEtiqueta
  })
  useEffect(() => {
    const alRecibir = (e: MessageEvent) => {
      if (e.source !== marco.current?.contentWindow) return
      const datos = e.data as { asistente?: unknown; etiqueta?: unknown } | null
      if (datos?.asistente === 'navegar' && typeof datos.etiqueta === 'string') irA.current(datos.etiqueta.slice(0, 80))
    }
    window.addEventListener('message', alRecibir)
    return () => window.removeEventListener('message', alRecibir)
  }, [])

  return (
    <div className="modulo__bloque">
      <section className="tarjeta" aria-labelledby="titulo-propuesta">
        <h2 id="titulo-propuesta">Propuesta de interfaz con IA</h2>
        <p className="texto-suave">
          La IA toma lo evaluado ({peticion.hallazgos.length} problemas heurísticos o del recorrido,{' '}
          {peticion.criterios.length} criterios de accesibilidad y {peticion.tareas.length} tareas con problemas) y propone
          el rediseño de una pantalla. Es un <strong>prototipo estático</strong> para validar la dirección: no modifica el
          sistema evaluado.
        </p>
        {esDemo ? (
          <p className="aviso" role="note">
            Las observaciones de ejemplo del asistente no se incluyen porque no son resultados reales.
          </p>
        ) : null}
        {pantallas.length > 0 ? (
          <div className="rejilla rejilla--2">
            <Campo
              id="prop-pantalla"
              etiqueta="Pantalla a rediseñar"
              ayuda="Se rediseña una sola pantalla: los problemas de otras pantallas no se mezclan en el prototipo."
            >
              <select id="prop-pantalla" value={pantalla} onChange={(e) => setPantallaElegida(e.target.value)}>
                {pantallas.map((p) => (
                  <option key={p} value={p}>
                    {p}
                    {estado.propuestas?.[p] ? ' (con propuesta)' : ''}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo
              id="prop-descripcion"
              etiqueta="Cómo es hoy esa pantalla (opcional)"
              ayuda="Por ejemplo: menú lateral oscuro, tabla de 13 columnas, filtros arriba y botones Editar y Eliminar por fila. Si analizaste la página, se completa sola con lo que se encontró."
            >
              <textarea
                id="prop-descripcion"
                rows={3}
                maxLength={600}
                value={descripcion}
                onChange={(e) => setDescripciones((d) => ({ ...d, [pantalla]: e.target.value }))}
              />
            </Campo>
          </div>
        ) : null}
        {pantallas.length > 0 ? (
          <div className="capturas" onPaste={alPegar}>
            <label htmlFor="prop-capturas" className="campo__etiqueta">
              Capturas de la pantalla actual (opcional, hasta {MAX_CAPTURAS})
            </label>
            <input
              id="prop-capturas"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              disabled={leyendo || capturasActuales.length >= MAX_CAPTURAS}
              onChange={(e) => {
                void agregarCapturas([...(e.target.files ?? [])])
                e.target.value = ''
              }}
            />
            <p className="campo__ayuda">
              La IA ve las capturas y construye el prototipo parecido a la pantalla real. También puedes pegar una con
              Ctrl + V. No incluyas contraseñas y revisa el prototipo: la IA puede repetir textos visibles de la captura.
            </p>
            {leyendo ? (
              <p className="cargando" role="status" aria-live="polite">
                <Spinner /> Preparando la captura…
              </p>
            ) : null}
            {errorCaptura ? (
              <p className="campo__error" role="alert">
                {errorCaptura}
              </p>
            ) : null}
            {capturasActuales.length > 0 ? (
              <ul className="capturas__lista" aria-label="Capturas adjuntas">
                {capturasActuales.map((c, i) => (
                  <li key={c.id} className="capturas__item">
                    <img src={c.vista} alt={`Captura ${i + 1} de ${pantalla}`} />
                    <BotonIcono
                      icono="papelera"
                      ayuda="Quitar"
                      peligro
                      etiqueta={`Quitar la captura ${i + 1}`}
                      onClick={() =>
                        setCapturas((m) => ({ ...m, [pantalla]: (m[pantalla] ?? []).filter((x) => x.id !== c.id) }))
                      }
                    />
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        <div className="modulo__acciones">
          <Boton variante="ia" onClick={() => generar()} disabled={!puedeGenerar || carga === 'cargando'}>
            {propuesta ? 'Regenerar propuesta' : 'Generar propuesta con IA'}
          </Boton>
          {pantallas.length > 1 ? (
            <Boton onClick={generarTodas} disabled={carga === 'cargando'}>
              {pantallas.some((p) => estado.propuestas?.[p])
                ? `Regenerar las ${pantallas.length} pantallas`
                : `Generar las ${pantallas.length} pantallas`}
            </Boton>
          ) : null}
          {!puedeGenerar ? (
            <span className="texto-suave">
              Registra al menos un problema, un criterio incumplido o una tarea con problemas.
            </span>
          ) : null}
        </div>

        {carga === 'cargando' && (
          <p className="cargando" role="status" aria-live="polite">
            <Spinner /> {progreso || 'Generando la propuesta…'}
          </p>
        )}
        {carga === 'error' && (
          <div className="alerta" role="alert">
            <p>{mensaje}</p>
            <Boton onClick={() => generar()}>Reintentar</Boton>
          </div>
        )}
        <p className="texto-suave" role="status" aria-live="polite">
          {aviso}
        </p>
      </section>

      {propuesta ? (
        <section className="tarjeta" aria-labelledby="titulo-resultado-propuesta">
          <div className="bloque bloque--ia">
            <header className="bloque__cabecera">
              <span className="bloque__etiqueta">Sugerido por IA</span>
              <span className="chip chip--neutro">{propuesta.origen === 'gemini' ? 'Gemini' : 'Simulado'}</span>
            </header>
            <h2 id="titulo-resultado-propuesta">{propuesta.prototipo.titulo}</h2>
            <p className="bloque__historia">{propuesta.resumen}</p>
            <p className="texto-suave">Generada el {formatearFechaHora(new Date(propuesta.generadaEn))}.</p>
          </div>

          <h3 className="bloque__subtitulo">Cambios propuestos</h3>
          <div className="dashboard__tabla">
            <table>
              <thead>
                <tr>
                  <th scope="col">Problema detectado</th>
                  <th scope="col">Cambio en la interfaz</th>
                  <th scope="col">Principio que lo justifica</th>
                </tr>
              </thead>
              <tbody>
                {propuesta.cambios.map((c, i) => (
                  <tr key={`${i}-${c.problema}`}>
                    <th scope="row">{c.problema}</th>
                    <td>{c.cambio}</td>
                    <td>{c.principio}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3 className="bloque__subtitulo">Prototipo</h3>
          <div className="pestanas" role="group" aria-label="Tamaño de la vista previa">
            {(['escritorio', 'movil'] as Vista[]).map((v) => (
              <button
                key={v}
                type="button"
                className={`pestanas__item${vista === v ? ' pestanas__item--activa' : ''}`}
                aria-pressed={vista === v}
                onClick={() => setVista(v)}
              >
                {v === 'escritorio' ? 'Escritorio' : 'Móvil (375 px)'}
              </button>
            ))}
          </div>
          <div className={`prototipo__marco prototipo__marco--${vista}`}>
            <iframe
              ref={marco}
              title={`Prototipo propuesto: ${propuesta.prototipo.titulo}`}
              sandbox={navegable ? 'allow-scripts' : ''}
              srcDoc={documentoPrototipo(propuesta.prototipo.titulo, propuesta.prototipo.html, { navegable })}
              className="prototipo__iframe"
            />
          </div>
          <p className="texto-suave">
            {navegable
              ? 'La vista previa está aislada: no carga recursos externos ni envía formularios. Al pulsar una opción de su menú se muestra la propuesta de esa pantalla (y se genera si falta); el resto de los enlaces no funciona.'
              : 'La vista previa está aislada: no ejecuta scripts ni carga recursos externos, y sus enlaces y formularios no funcionan.'}
          </p>

          <div className="modulo__acciones">
            <Boton
              variante="primario"
              onClick={() =>
                descargarArchivo(
                  nombreArchivoPrototipo(estado.sistema.nombre, new Date()),
                  documentoPrototipo(propuesta.prototipo.titulo, propuesta.prototipo.html),
                  'text/html;charset=utf-8',
                )
              }
            >
              Descargar prototipo (.html)
            </Boton>
            <Boton onClick={() => dispatch({ tipo: 'PROPUESTA_DESCARTAR', pantalla: propuesta.pantalla })}>
              Descartar propuesta
            </Boton>
          </div>
        </section>
      ) : null}
    </div>
  )
}
