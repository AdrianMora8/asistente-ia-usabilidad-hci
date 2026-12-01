import { useEffect, useMemo, useState } from 'react'
import { Boton, Campo } from '../../components/ui'
import { useSesion } from '../../state/useSesion'
import { descargarArchivo } from '../export/descargas'
import {
  advertencias,
  cargarContexto,
  CONTEXTO_VACIO,
  filasComparacion,
  generarMarkdownComparacion,
  guardarContexto,
  metricasPorVersion,
} from './metricasVersion'
import type { ContextoComparacion } from './metricasVersion'
import type { RespuestaSus } from './sus'

interface Props {
  respuestasSus: RespuestaSus[]
  persistir?: boolean
}

function nombreArchivo(ahora: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0')
  return `comparacion-inicial-final-${ahora.getFullYear()}-${dos(ahora.getMonth() + 1)}-${dos(ahora.getDate())}.md`
}

export function Comparacion({ respuestasSus, persistir = true }: Props) {
  const { estado } = useSesion()
  const { sesion } = estado
  const [contexto, setContexto] = useState<ContextoComparacion>(() => (persistir ? cargarContexto() : CONTEXTO_VACIO))
  const [nueva, setNueva] = useState({ hallazgo: '', correccion: '', evidencia: '' })
  const [intento, setIntento] = useState(false)

  useEffect(() => {
    if (persistir) guardarContexto(contexto)
  }, [contexto, persistir])

  const metricas = useMemo(() => metricasPorVersion(sesion.observaciones, respuestasSus), [sesion.observaciones, respuestasSus])
  const filas = filasComparacion(metricas)
  const avisos = advertencias(metricas)
  const errorCorreccion = intento && (nueva.hallazgo.trim() === '' || nueva.correccion.trim() === '')

  function agregar() {
    setIntento(true)
    if (nueva.hallazgo.trim() === '' || nueva.correccion.trim() === '') return
    setContexto((c) => ({
      ...c,
      correcciones: [
        ...c.correcciones,
        {
          id: crypto.randomUUID(),
          hallazgo: nueva.hallazgo.trim(),
          correccion: nueva.correccion.trim(),
          evidencia: nueva.evidencia.trim(),
        },
      ],
    }))
    setNueva({ hallazgo: '', correccion: '', evidencia: '' })
    setIntento(false)
  }

  function descargar() {
    const ahora = new Date()
    descargarArchivo(
      nombreArchivo(ahora),
      generarMarkdownComparacion(metricas, contexto, ahora, sesion.demo === true),
      'text/markdown;charset=utf-8',
    )
  }

  return (
    <>
      {sesion.demo ? (
        <p className="aviso" role="note">
          La sesión del asistente contiene datos de demostración: las métricas de tareas de esta comparación no son
          resultados reales.
        </p>
      ) : null}

      <section className="tarjeta" aria-labelledby="titulo-comparacion">
        <h2 id="titulo-comparacion">Comparación entre la versión inicial y la final</h2>
        <p className="texto-suave">
          Las métricas salen de las observaciones del asistente (según la versión elegida al registrarlas) y de los
          cuestionarios SUS. Éxito significa tarea completada sin ayuda. Las observaciones sin versión se cuentan como
          versión final.
        </p>

        <div className="dashboard__tabla">
          <table>
            <thead>
              <tr>
                <th scope="col">Indicador</th>
                <th scope="col">Versión inicial</th>
                <th scope="col">Versión final</th>
                <th scope="col">Diferencia (final − inicial)</th>
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.indicador}>
                  <th scope="row">{f.indicador}</th>
                  <td>{f.inicial}</td>
                  <td>{f.final}</td>
                  <td>{f.diferencia}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {avisos.length > 0 ? (
          <ul className="aviso comparacion__avisos" role="note" aria-label="Advertencias sobre la muestra">
            {avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        ) : null}
        <p className="texto-suave">
          Una diferencia no demuestra por sí sola que el cambio se deba a las mejoras: considera el tamaño de la muestra
          y las condiciones de cada prueba.
        </p>
      </section>

      <section className="tarjeta" aria-labelledby="titulo-contexto">
        <h2 id="titulo-contexto">Contexto de la comparación</h2>
        <Campo id="cmp-condiciones" etiqueta="Condiciones de las pruebas y diferencias entre ellas">
          <textarea
            id="cmp-condiciones"
            rows={3}
            value={contexto.condiciones}
            onChange={(e) => setContexto({ ...contexto, condiciones: e.target.value })}
          />
        </Campo>
        <Campo id="cmp-limitaciones" etiqueta="Limitaciones">
          <textarea
            id="cmp-limitaciones"
            rows={3}
            value={contexto.limitaciones}
            onChange={(e) => setContexto({ ...contexto, limitaciones: e.target.value })}
          />
        </Campo>
      </section>

      <section className="tarjeta" aria-labelledby="titulo-correcciones">
        <h2 id="titulo-correcciones">Correcciones validadas</h2>
        <p className="texto-suave">
          Relaciona cada hallazgo con la corrección hecha y su evidencia (issue, commit, captura antes/después o prueba
          con usuarios).
        </p>
        {contexto.correcciones.length === 0 ? (
          <p className="dashboard__vacio">Aún no hay correcciones registradas.</p>
        ) : (
          <div className="dashboard__tabla">
            <table>
              <thead>
                <tr>
                  <th scope="col">Hallazgo</th>
                  <th scope="col">Corrección</th>
                  <th scope="col">Evidencia</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {contexto.correcciones.map((c) => (
                  <tr key={c.id}>
                    <th scope="row">{c.hallazgo}</th>
                    <td>{c.correccion}</td>
                    <td>{c.evidencia || '—'}</td>
                    <td>
                      <Boton
                        aria-label={`Quitar la corrección de ${c.hallazgo}`}
                        onClick={() =>
                          setContexto((x) => ({ ...x, correcciones: x.correcciones.filter((y) => y.id !== c.id) }))
                        }
                      >
                        Quitar
                      </Boton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="rejilla rejilla--3">
          <Campo
            id="cor-hallazgo"
            etiqueta="Hallazgo"
            error={intento && nueva.hallazgo.trim() === '' ? 'Describe el hallazgo.' : undefined}
          >
            <input
              id="cor-hallazgo"
              value={nueva.hallazgo}
              aria-invalid={intento && nueva.hallazgo.trim() === '' ? true : undefined}
              onChange={(e) => setNueva({ ...nueva, hallazgo: e.target.value })}
            />
          </Campo>
          <Campo
            id="cor-correccion"
            etiqueta="Corrección realizada"
            error={intento && nueva.correccion.trim() === '' ? 'Describe la corrección.' : undefined}
          >
            <input
              id="cor-correccion"
              value={nueva.correccion}
              aria-invalid={intento && nueva.correccion.trim() === '' ? true : undefined}
              onChange={(e) => setNueva({ ...nueva, correccion: e.target.value })}
            />
          </Campo>
          <Campo id="cor-evidencia" etiqueta="Evidencia (opcional)">
            <input
              id="cor-evidencia"
              value={nueva.evidencia}
              onChange={(e) => setNueva({ ...nueva, evidencia: e.target.value })}
            />
          </Campo>
        </div>
        <div className="modulo__acciones">
          <Boton variante="primario" onClick={agregar}>
            Agregar corrección
          </Boton>
          {errorCorreccion ? (
            <span className="campo__error" role="alert">
              Completa el hallazgo y la corrección.
            </span>
          ) : null}
        </div>
      </section>

      <div className="modulo__acciones">
        <Boton variante="primario" onClick={descargar}>
          Descargar comparación (.md)
        </Boton>
      </div>
    </>
  )
}
