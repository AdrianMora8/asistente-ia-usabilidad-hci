import { useState } from 'react'
import { Boton, Campo, Spinner } from '../../components/ui'
import { abrirNavegador, analizarPagina, capturarPantallas, cerrarNavegador, ErrorApi } from '../../services/api'
import { useSesion } from '../../state/useSesion'
import type { EstadoNavegador, ResultadoAnalisis, TareaSugerida } from '../../types/pagina'
import { nombrePantalla } from './analisis'
import { crearEjemploAutoSolucion, TAREAS_AUTOSOLUCION } from './ejemploAutoSolucion'
import type { AccionMatrices, EstadoMatrices } from './estado'

export type VistaDestino = 'heuristica' | 'accesibilidad' | 'propuesta' | 'trazabilidad'

interface Props {
  estado: EstadoMatrices
  dispatch: (accion: AccionMatrices) => void
  onIr?: (vista: VistaDestino) => void
  /** true en la aplicación de una sola URL: no hay plan de pruebas y la dirección simple ya está en la caja principal. */
  sinPlan?: boolean
}

type Modo = 'url' | 'navegador' | 'html'
type Carga = 'reposo' | 'analizando' | 'abriendo' | 'capturando'

interface Resumen {
  pantallas: string[]
  hallazgos: number
  medido: boolean
  advertencias: string[]
  tareas: TareaSugerida[]
}

const MODOS: { id: Modo; etiqueta: string }[] = [
  { id: 'url', etiqueta: 'Desde una dirección (URL)' },
  { id: 'navegador', etiqueta: 'Con inicio de sesión (navegador)' },
  { id: 'html', etiqueta: 'Pegar HTML' },
]

const textoPantallas = (n: number) => (n === 1 ? '1 pantalla' : `${n} pantallas`)

export function AnalizarPagina({ estado, dispatch, onIr, sinPlan = false }: Props) {
  const { dispatch: despacharSesion } = useSesion()
  const [modo, setModo] = useState<Modo>(sinPlan ? 'navegador' : 'url')
  const [url, setUrl] = useState('')
  const [html, setHtml] = useState('')
  const [renderizar, setRenderizar] = useState(false)
  const [permitirLocal, setPermitirLocal] = useState(false)
  const [soloActual, setSoloActual] = useState(false)
  const [maxPantallas, setMaxPantallas] = useState('12')
  const [carga, setCarga] = useState<Carga>('reposo')
  const [error, setError] = useState<{ mensaje: string; campos: Record<string, string> } | null>(null)
  const [ventana, setVentana] = useState<EstadoNavegador>({ abierta: false })
  const [resumen, setResumen] = useState<Resumen | null>(null)
  const [tareasAgregadas, setTareasAgregadas] = useState<number | null>(null)

  const pantallas = estado.pantallas ?? []
  const ocupado = carga !== 'reposo'

  function fallar(e: unknown, mensajeGeneral: string) {
    setError({ mensaje: e instanceof ErrorApi ? e.message : mensajeGeneral, campos: e instanceof ErrorApi ? (e.campos ?? {}) : {} })
  }

  function registrar(resultados: ResultadoAnalisis[], extra: string[] = []) {
    const nombres: string[] = []
    const fecha = new Date().toISOString()
    for (const resultado of resultados) {
      const nombre = nombrePantalla(resultado)
      dispatch({ tipo: 'ANALISIS_APLICAR', resultado, pantalla: nombre, fecha })
      nombres.push(nombre)
    }
    setTareasAgregadas(null)
    setResumen({
      pantallas: nombres,
      hallazgos: resultados.reduce((suma, r) => suma + r.hallazgos.length, 0),
      medido: resultados.some((r) => r.medido),
      advertencias: [...new Set([...resultados.flatMap((r) => r.advertencias), ...extra])],
      tareas: resultados[0]?.tareasSugeridas ?? [],
    })
  }

  async function analizar() {
    setError(null)
    if (modo === 'html' ? html.trim() === '' : url.trim() === '') {
      setError({
        mensaje: modo === 'html' ? 'Pega el HTML de la página.' : 'Escribe la dirección de la página.',
        campos: { [modo === 'html' ? 'html' : 'url']: modo === 'html' ? 'Pega el HTML de la página.' : 'Escribe la dirección de la página.' },
      })
      return
    }
    setCarga('analizando')
    try {
      const r =
        modo === 'html'
          ? await analizarPagina({ html, url: url.trim() || undefined })
          : await analizarPagina({ url: url.trim(), renderizar, permitirLocal })
      registrar([r])
    } catch (e) {
      fallar(e, 'No se pudo analizar la página. Inténtalo de nuevo.')
    } finally {
      setCarga('reposo')
    }
  }

  async function abrir() {
    setError(null)
    if (url.trim() === '') {
      setError({ mensaje: 'Escribe la dirección de la pantalla de entrada.', campos: { url: 'Escribe la dirección de la pantalla de entrada.' } })
      return
    }
    setCarga('abriendo')
    try {
      setVentana(await abrirNavegador(url.trim()))
    } catch (e) {
      fallar(e, 'No se pudo abrir el navegador.')
    } finally {
      setCarga('reposo')
    }
  }

  async function capturar() {
    setError(null)
    setCarga('capturando')
    try {
      const max = Math.min(Math.max(Number(maxPantallas) || 12, 1), 30)
      const r = await capturarPantallas({ maxPantallas: soloActual ? undefined : max, soloActual })
      registrar(r.pantallas)
      await cerrarNavegador().catch(() => undefined)
      setVentana({ abierta: false })
    } catch (e) {
      fallar(e, 'No se pudieron capturar las pantallas.')
    } finally {
      setCarga('reposo')
    }
  }

  async function cerrar() {
    await cerrarNavegador().catch(() => undefined)
    setVentana({ abierta: false })
  }

  function cargarEjemplo() {
    const hayDatos = estado.heuristica.length > 0 || estado.recorrido.length > 0 || pantallas.length > 0
    if (hayDatos && !window.confirm('Se reemplazarán las matrices actuales por el ejemplo de AutoSolución. ¿Continuar?')) return
    dispatch({ tipo: 'EJEMPLO_CARGAR', ejemplo: crearEjemploAutoSolucion(new Date().toISOString()) })
    setResumen(null)
  }

  function agregarTareas(tareas: TareaSugerida[]) {
    despacharSesion({ tipo: 'TAREAS_SUGERIDAS_AGREGAR', tareas })
    setTareasAgregadas(tareas.length)
  }

  return (
    <div className="modulo__bloque">
      <section className="tarjeta" aria-labelledby="titulo-analizar">
        <h2 id="titulo-analizar">Analizar una página</h2>
        <p className="texto-suave">
          Pega la dirección de una página (o su HTML) y la aplicación la revisa con WCAG 2.2 y las heurísticas de Nielsen:
          llena la matriz heurística y la de accesibilidad con la evidencia de cada problema, y deja lista la estructura de
          la pantalla para pedir una propuesta de interfaz. Es una revisión de expertos: no inventa participantes ni
          resultados.
        </p>

        <div className="pestanas" role="group" aria-label="Origen del análisis">
          {MODOS.filter((m) => !sinPlan || m.id !== 'url').map((m) => (
            <button
              key={m.id}
              type="button"
              className={`pestanas__item${modo === m.id ? ' pestanas__item--activa' : ''}`}
              aria-pressed={modo === m.id}
              onClick={() => {
                setModo(m.id)
                setError(null)
              }}
            >
              {m.etiqueta}
            </button>
          ))}
        </div>

        {error ? (
          <div className="alerta" role="alert">
            <p>{error.mensaje}</p>
          </div>
        ) : null}

        <div className="rejilla rejilla--2">
          <Campo
            id="an-url"
            etiqueta={modo === 'html' ? 'Dirección de origen (opcional)' : 'Dirección de la página'}
            error={error?.campos.url}
            ayuda={
              modo === 'navegador'
                ? 'Pantalla de entrada, por ejemplo https://sitio.com/login. Se abre una ventana de Chrome o Edge en tu equipo.'
                : 'Ejemplo: https://sitio.com/login. Para páginas locales (localhost) marca la casilla de abajo.'
            }
          >
            <input
              id="an-url"
              type="text"
              inputMode="url"
              autoComplete="off"
              placeholder="https://"
              maxLength={2000}
              value={url}
              aria-invalid={error?.campos.url ? true : undefined}
              aria-describedby={error?.campos.url ? 'an-url-error' : undefined}
              onChange={(e) => setUrl(e.target.value)}
            />
          </Campo>
        </div>

        {modo === 'url' ? (
          <div className="casillas">
            <label className="casilla">
              <input type="checkbox" checked={renderizar} onChange={(e) => setRenderizar(e.target.checked)} />
              <span>
                Renderizar con navegador: ejecuta el JavaScript de la página y mide el contraste y el tamaño de los
                controles (solo en tu equipo).
              </span>
            </label>
            <label className="casilla">
              <input type="checkbox" checked={permitirLocal} onChange={(e) => setPermitirLocal(e.target.checked)} />
              <span>Permitir dirección local (localhost o red privada; solo en tu equipo).</span>
            </label>
          </div>
        ) : null}

        {modo === 'navegador' ? (
          <div className="modulo__bloque">
            <p className="aviso" role="note">
              <strong>1)</strong> Pulsa «Abrir navegador». <strong>2)</strong> Inicia sesión <strong>tú</strong> en la
              ventana que aparece: la aplicación no escribe ni guarda contraseñas. <strong>3)</strong> Pulsa «Capturar
              pantallas»: se recorren los enlaces del mismo sitio (solo se navega; no se pulsan botones ni se envían
              formularios) y los datos de las tablas se reemplazan por «[dato]» antes de analizar.
            </p>
            <label className="casilla">
              <input type="checkbox" checked={soloActual} onChange={(e) => setSoloActual(e.target.checked)} />
              <span>
                Solo la pantalla que tengo abierta en la ventana (ideal para rediseñar <em>una</em> pantalla: antes de
                capturar, navega hasta ella).
              </span>
            </label>
            {!soloActual ? (
              <div className="rejilla rejilla--2">
                <Campo id="an-max" etiqueta="Máximo de pantallas">
                  <input
                    id="an-max"
                    type="number"
                    min={1}
                    max={30}
                    value={maxPantallas}
                    onChange={(e) => setMaxPantallas(e.target.value)}
                  />
                </Campo>
              </div>
            ) : null}
            <div className="modulo__acciones">
              <Boton onClick={abrir} disabled={ocupado}>
                {ventana.abierta ? 'Reabrir navegador' : 'Abrir navegador'}
              </Boton>
              <Boton variante="primario" onClick={capturar} disabled={ocupado || !ventana.abierta}>
                Capturar pantallas
              </Boton>
              {ventana.abierta ? <Boton onClick={cerrar}>Cerrar navegador</Boton> : null}
            </div>
            {ventana.abierta ? <p className="texto-suave">Ventana abierta en: {ventana.url}</p> : null}
          </div>
        ) : null}

        {modo === 'html' ? (
          <Campo
            id="an-html"
            etiqueta="HTML de la página"
            error={error?.campos.html}
            ayuda="Para páginas que exigen iniciar sesión o se construyen con JavaScript: ábrela, pulsa F12 → Consola y ejecuta copy(document.documentElement.outerHTML); luego pega aquí."
          >
            <textarea
              id="an-html"
              rows={8}
              spellCheck={false}
              value={html}
              aria-invalid={error?.campos.html ? true : undefined}
              aria-describedby={error?.campos.html ? 'an-html-error' : undefined}
              onChange={(e) => setHtml(e.target.value)}
            />
          </Campo>
        ) : null}

        <p className="texto-suave">
          No pegues contraseñas ni datos personales: el resultado se guarda en este navegador y la estructura de la
          pantalla se envía a la IA al pedir una propuesta. Sin navegador el análisis es <strong>estático</strong>:
          comprueba etiquetas, texto alternativo, idioma, título, encabezados, nombres accesibles, autocomplete y
          recuperación de contraseña. Con navegador además mide contraste y tamaño de controles. El recorrido con teclado y
          los principios de Gestalt quedan sin verificar para completarlos a mano.
        </p>

        {modo !== 'navegador' ? (
          <div className="modulo__acciones">
            <Boton variante="ia" onClick={analizar} disabled={ocupado}>
              Analizar esta página
            </Boton>
          </div>
        ) : null}

        {ocupado ? (
          <p className="cargando" role="status" aria-live="polite">
            <Spinner />{' '}
            {carga === 'abriendo'
              ? 'Abriendo el navegador…'
              : carga === 'capturando'
                ? 'Capturando y analizando las pantallas…'
                : 'Analizando la página…'}
          </p>
        ) : null}
      </section>

      {resumen ? (
        <section className="tarjeta" aria-labelledby="titulo-resumen-analisis">
          <h2 id="titulo-resumen-analisis">Análisis listo</h2>
          <p role="status">
            Se analizó {textoPantallas(resumen.pantallas.length)} ({resumen.pantallas.join(', ')}) y se registraron{' '}
            <strong>{resumen.hallazgos}</strong> {resumen.hallazgos === 1 ? 'hallazgo' : 'hallazgos'}.{' '}
            {resumen.medido ? 'Se midieron el contraste y el tamaño de los controles.' : 'Análisis estático del HTML.'}
          </p>
          {resumen.advertencias.map((a) => (
            <p key={a} className="aviso" role="note">
              {a}
            </p>
          ))}
          <div className="modulo__acciones">
            <Boton variante="primario" onClick={() => onIr?.('heuristica')}>
              Ver matriz heurística
            </Boton>
            <Boton onClick={() => onIr?.('accesibilidad')}>Ver accesibilidad</Boton>
            <Boton onClick={() => onIr?.('propuesta')}>Proponer interfaz</Boton>
          </div>
          {!sinPlan && resumen.tareas.length > 0 ? (
            <div className="importar">
              <p className="importar__texto">
                <strong>Tareas para la prueba con personas:</strong> {resumen.tareas.map((t) => t.descripcion).join('; ')}.
              </p>
              <Boton onClick={() => agregarTareas(resumen.tareas)} disabled={tareasAgregadas !== null}>
                Agregar {resumen.tareas.length} tareas sugeridas al plan
              </Boton>
              <p className="texto-suave" role="status" aria-live="polite">
                {tareasAgregadas === null ? '' : 'Tareas agregadas al plan (las repetidas no se duplican). Edítalas en el Asistente IA.'}
              </p>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="tarjeta" aria-labelledby="titulo-pantallas">
        <h2 id="titulo-pantallas">Pantallas analizadas</h2>
        {pantallas.length === 0 ? (
          <p className="texto-suave">Aún no se analizó ninguna pantalla.</p>
        ) : (
          <div className="dashboard__tabla">
            <table>
              <thead>
                <tr>
                  <th scope="col">Pantalla</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Hallazgos</th>
                  <th scope="col">Medidas</th>
                  <th scope="col">Acción</th>
                </tr>
              </thead>
              <tbody>
                {pantallas.map((p) => (
                  <tr key={p.nombre}>
                    <th scope="row">{p.nombre}</th>
                    <td>{{ login: 'Inicio de sesión', formulario: 'Formulario', generica: 'Página' }[p.tipoPagina]}</td>
                    <td>{estado.heuristica.filter((h) => h.pantalla === p.nombre && h.severidad > 0).length}</td>
                    <td>{p.medido ? 'Contraste y controles' : 'Solo HTML'}</td>
                    <td>
                      <Boton
                        onClick={() => {
                          if (window.confirm(`¿Quitar la pantalla ${p.nombre} con sus hallazgos automáticos y su propuesta?`)) {
                            dispatch({ tipo: 'PANTALLA_QUITAR', pantalla: p.nombre })
                          }
                        }}
                      >
                        Quitar {p.nombre}
                      </Boton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="texto-suave">
          Volver a analizar una pantalla actualiza sus hallazgos automáticos; lo que editaste a mano se conserva.
        </p>
      </section>

      <section className="tarjeta" aria-labelledby="titulo-ejemplo">
        <h2 id="titulo-ejemplo">Ejemplo: inicio de sesión de AutoSolución</h2>
        <p className="texto-suave">
          Carga los hallazgos medidos en la pantalla de acceso del sistema de un taller (sin credenciales ni resultados de
          pruebas con personas) para recorrer las matrices, la trazabilidad y la propuesta sin analizar nada. Es un
          ejemplo: no lo presentes como tu evaluación.
        </p>
        {estado.ejemplo ? (
          <p className="aviso aviso--demo" role="note">
            <strong>Ejemplo cargado.</strong> Los datos son de demostración.
          </p>
        ) : null}
        <div className="modulo__acciones">
          <Boton onClick={cargarEjemplo}>Cargar ejemplo de AutoSolución</Boton>
          {estado.ejemplo ? (
            <>
              {sinPlan ? null : (
                <Boton onClick={() => agregarTareas(TAREAS_AUTOSOLUCION)} disabled={tareasAgregadas !== null}>
                  Agregar sus tareas al plan
                </Boton>
              )}
              <Boton onClick={() => dispatch({ tipo: 'RESTABLECER' })}>Quitar ejemplo</Boton>
            </>
          ) : null}
        </div>
      </section>
    </div>
  )
}
