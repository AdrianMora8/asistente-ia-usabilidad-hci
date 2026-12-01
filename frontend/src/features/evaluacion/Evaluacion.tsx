import { useEffect, useState } from 'react'
import { Boton, BotonIcono, Campo } from '../../components/ui'
import { enfocarPrimerError } from '../../lib/campo'
import {
  cargarSus,
  ESCALA_SUS,
  ETIQUETA_VERSION,
  EXTREMOS_SUS,
  guardarSus,
  interpretarSus,
  ITEMS_SUS,
  puntajeSus,
  resumenPorVersion,
} from './sus'
import { Comparacion } from './Comparacion'
import type { RespuestaSus, VersionEvaluada } from './sus'
import './evaluacion.css'

function textoPromedio(promedio: number | null): string {
  return promedio === null ? 'Sin datos' : `${promedio} / 100`
}

export function Evaluacion({ persistir = true }: { persistir?: boolean }) {
  const [lista, setLista] = useState<RespuestaSus[]>(() => (persistir ? cargarSus() : []))
  const [participante, setParticipante] = useState('')
  const [version, setVersion] = useState<VersionEvaluada>('final')
  const [valores, setValores] = useState<(number | null)[]>(() => ITEMS_SUS.map(() => null))
  const [intento, setIntento] = useState(false)
  const [vista, setVista] = useState<'sus' | 'comparacion'>('sus')

  useEffect(() => {
    if (persistir) guardarSus(lista)
  }, [lista, persistir])

  const faltantes = valores.filter((v) => v === null).length
  const errorParticipante = intento && participante.trim().length < 2
  const resumen = resumenPorVersion(lista)
  const inicial = resumen[0]
  const final = resumen[1]
  const diferencia =
    inicial.promedio !== null && final.promedio !== null
      ? Math.round((final.promedio - inicial.promedio) * 10) / 10
      : null

  function guardar() {
    setIntento(true)
    if (participante.trim().length < 2 || faltantes > 0) {
      enfocarPrimerError()
      return
    }
    setLista((actual) => [
      ...actual,
      {
        id: crypto.randomUUID(),
        participante: participante.trim(),
        version,
        respuestas: valores as number[],
        creadaEn: new Date().toISOString(),
      },
    ])
    setParticipante('')
    setValores(ITEMS_SUS.map(() => null))
    setIntento(false)
  }

  return (
    <div className="evaluacion">
      <div className="ejecucion__barra">
        <div>
          <h2 className="ejecucion__proyecto">Evaluación de usabilidad</h2>
          <p className="texto-suave">
            Registra las respuestas reales de cada participante y compara la versión inicial con la final.
          </p>
        </div>
      </div>

      <div className="pestanas" role="group" aria-label="Secciones de la evaluación">
        <button
          type="button"
          className={`pestanas__item${vista === 'sus' ? ' pestanas__item--activa' : ''}`}
          aria-pressed={vista === 'sus'}
          onClick={() => setVista('sus')}
        >
          Cuestionario SUS
        </button>
        <button
          type="button"
          className={`pestanas__item${vista === 'comparacion' ? ' pestanas__item--activa' : ''}`}
          aria-pressed={vista === 'comparacion'}
          onClick={() => setVista('comparacion')}
        >
          Comparación inicial / final
        </button>
      </div>

      {vista === 'comparacion' ? <Comparacion respuestasSus={lista} persistir={persistir} /> : null}

      {vista === 'sus' && (
      <>
      <section className="tarjeta" aria-labelledby="titulo-sus-form">
        <h2 id="titulo-sus-form">Nuevo cuestionario SUS</h2>
        <div className="rejilla rejilla--2">
          <Campo
            id="sus-participante"
            etiqueta="Participante (nombre o código)"
            error={errorParticipante ? 'Escribe el nombre o código del participante.' : undefined}
          >
            <input
              id="sus-participante"
              value={participante}
              aria-invalid={errorParticipante ? true : undefined}
              aria-describedby={errorParticipante ? 'sus-participante-error' : undefined}
              onChange={(e) => setParticipante(e.target.value)}
            />
          </Campo>
          <Campo id="sus-version" etiqueta="Versión evaluada">
            <select
              id="sus-version"
              value={version}
              onChange={(e) => setVersion(e.target.value as VersionEvaluada)}
            >
              <option value="inicial">{ETIQUETA_VERSION.inicial}</option>
              <option value="final">{ETIQUETA_VERSION.final}</option>
            </select>
          </Campo>
        </div>

        <p className="texto-suave">
          1 = {EXTREMOS_SUS[1]} · 5 = {EXTREMOS_SUS[5]}
        </p>
        {ITEMS_SUS.map((texto, indice) => {
          const sinResponder = intento && valores[indice] === null
          return (
            <fieldset key={texto} className="sus__item">
              <legend>
                {indice + 1}. {texto}
              </legend>
              <div className="grupo-radio__opciones">
                {ESCALA_SUS.map((valor) => (
                  <label key={valor} className="radio">
                    <input
                      type="radio"
                      name={`sus-${indice}`}
                      value={valor}
                      checked={valores[indice] === valor}
                      aria-invalid={sinResponder ? true : undefined}
                      onChange={() => setValores((actual) => actual.map((v, i) => (i === indice ? valor : v)))}
                    />
                    {valor}
                  </label>
                ))}
              </div>
              {sinResponder ? (
                <p className="campo__error" role="alert">
                  Responde este ítem.
                </p>
              ) : null}
            </fieldset>
          )
        })}

        <div className="modulo__acciones">
          <Boton variante="primario" onClick={guardar}>
            Guardar cuestionario
          </Boton>
          <span className="texto-suave" role="status" aria-live="polite">
            {faltantes === 0 ? 'Todos los ítems respondidos.' : `Faltan ${faltantes} de 10 ítems.`}
          </span>
        </div>
      </section>

      <section className="tarjeta" aria-labelledby="titulo-sus-res">
        <h2 id="titulo-sus-res">Resultados</h2>
        <dl className="dashboard__kpis">
          {resumen.map((r) => (
            <div key={r.version} className="kpi-tarjeta">
              <dt>
                {ETIQUETA_VERSION[r.version]} ({r.participantes} {r.participantes === 1 ? 'participante' : 'participantes'})
              </dt>
              <dd>{textoPromedio(r.promedio)}</dd>
            </div>
          ))}
          <div className="kpi-tarjeta">
            <dt>Cambio entre versiones</dt>
            <dd>{diferencia === null ? 'Sin datos' : `${diferencia > 0 ? '+' : ''}${diferencia} puntos`}</dd>
          </div>
        </dl>
        {lista.length < 3 ? (
          <p className="texto-suave">
            Con menos de 3 participantes por versión el promedio es solo orientativo.
          </p>
        ) : null}

        {lista.length === 0 ? (
          <p className="dashboard__vacio">Aún no hay cuestionarios registrados.</p>
        ) : (
          <div className="dashboard__tabla">
            <table>
              <thead>
                <tr>
                  <th scope="col">Participante</th>
                  <th scope="col">Versión</th>
                  <th scope="col">Puntaje SUS</th>
                  <th scope="col">Lectura</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {lista.map((r) => {
                  const puntaje = puntajeSus(r.respuestas)
                  return (
                    <tr key={r.id}>
                      <th scope="row">{r.participante}</th>
                      <td>{ETIQUETA_VERSION[r.version]}</td>
                      <td>{puntaje}</td>
                      <td>{interpretarSus(puntaje)}</td>
                      <td>
                        <BotonIcono
                          icono="papelera"
                          ayuda="Eliminar"
                          peligro
                          etiqueta={`Eliminar el cuestionario de ${r.participante}`}
                          onClick={() => {
                            if (window.confirm('¿Eliminar este cuestionario?')) {
                              setLista((actual) => actual.filter((x) => x.id !== r.id))
                            }
                          }}
                        />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </>
      )}
    </div>
  )
}
