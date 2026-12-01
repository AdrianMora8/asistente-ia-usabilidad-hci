import { useMemo, useState } from 'react'
import { Boton, Campo, Spinner } from '../../components/ui'
import type { Observacion } from '../../types/contrato'
import { ErrorApi, proponerInterfaz } from '../../services/api'
import { useSesion } from '../../state/useSesion'
import { descargarArchivo } from '../export/descargas'
import { formatearFechaHora } from '../export/formato'
import { PREGUNTAS_RECORRIDO } from './datos'
import { construirPeticionPropuesta, hayAlgoQueProponer, pantallasConProblemas } from './estado'
import type { AccionMatrices, EstadoMatrices } from './estado'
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
  const [vista, setVista] = useState<Vista>('escritorio')
  const [pantallaElegida, setPantallaElegida] = useState('')
  const [descripcion, setDescripcion] = useState('')

  // La propuesta rediseña UNA pantalla: por defecto la que tiene los problemas más graves.
  const pantallas = useMemo(() => pantallasConProblemas(estado), [estado])
  const pantalla = pantallas.includes(pantallaElegida) ? pantallaElegida : (pantallas[0] ?? '')

  const peticion = useMemo(
    () =>
      construirPeticionPropuesta(estado, observaciones, tareas, PREGUNTAS_RECORRIDO, {
        pantalla: pantalla || undefined,
        descripcionPantalla: descripcion,
      }),
    [estado, observaciones, tareas, pantalla, descripcion],
  )
  const puedeGenerar = hayAlgoQueProponer(peticion)
  const propuesta = estado.propuesta

  async function generar() {
    setCarga('cargando')
    try {
      const r = await proponerInterfaz(peticion)
      dispatch({ tipo: 'PROPUESTA_GUARDAR', propuesta: { ...r, generadaEn: new Date().toISOString() } })
      setCarga('reposo')
    } catch (error) {
      setMensaje(error instanceof ErrorApi ? error.message : 'Ocurrió un error inesperado. Inténtalo de nuevo.')
      setCarga('error')
    }
  }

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
                  </option>
                ))}
              </select>
            </Campo>
            <Campo
              id="prop-descripcion"
              etiqueta="Cómo es hoy esa pantalla (opcional)"
              ayuda="Por ejemplo: menú lateral oscuro, tabla de 13 columnas, filtros arriba y botones Editar y Eliminar por fila."
            >
              <textarea
                id="prop-descripcion"
                rows={3}
                maxLength={600}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
            </Campo>
          </div>
        ) : null}
        <div className="modulo__acciones">
          <Boton variante="ia" onClick={generar} disabled={!puedeGenerar || carga === 'cargando'}>
            {propuesta ? 'Regenerar propuesta' : 'Generar propuesta con IA'}
          </Boton>
          {!puedeGenerar ? (
            <span className="texto-suave">
              Registra al menos un problema, un criterio incumplido o una tarea con problemas.
            </span>
          ) : null}
        </div>

        {carga === 'cargando' && (
          <p className="cargando" role="status" aria-live="polite">
            <Spinner /> Generando la propuesta…
          </p>
        )}
        {carga === 'error' && (
          <div className="alerta" role="alert">
            <p>{mensaje}</p>
            <Boton onClick={generar}>Reintentar</Boton>
          </div>
        )}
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
              title={`Prototipo propuesto: ${propuesta.prototipo.titulo}`}
              sandbox=""
              srcDoc={documentoPrototipo(propuesta.prototipo.titulo, propuesta.prototipo.html)}
              className="prototipo__iframe"
            />
          </div>
          <p className="texto-suave">
            La vista previa está aislada: no ejecuta scripts ni carga recursos externos, y sus enlaces y formularios no
            funcionan.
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
            <Boton onClick={() => dispatch({ tipo: 'PROPUESTA_DESCARTAR' })}>Descartar propuesta</Boton>
          </div>
        </section>
      ) : null}
    </div>
  )
}
