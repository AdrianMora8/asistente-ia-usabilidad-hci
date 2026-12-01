import { useState } from 'react'
import { Boton, BotonIcono, Campo } from '../../components/ui'
import { enfocarPrimerError, propsCampo } from '../../lib/campo'
import { PREGUNTAS_RECORRIDO } from './datos'
import { pasoConProblemas } from './estado'
import type { AccionMatrices, EstadoMatrices } from './estado'

interface Props {
  estado: EstadoMatrices
  dispatch: (accion: AccionMatrices) => void
}

interface Formulario {
  tarea: string
  paso: string
  respuestas: boolean[]
  observacion: string
}

const VACIO: Formulario = {
  tarea: '',
  paso: '',
  respuestas: PREGUNTAS_RECORRIDO.map(() => true),
  observacion: '',
}

function validar(f: Formulario): Partial<Record<'tarea' | 'paso' | 'observacion', string>> {
  const e: Partial<Record<'tarea' | 'paso' | 'observacion', string>> = {}
  if (f.tarea.trim().length < 3 || f.tarea.trim().length > 150) e.tarea = 'Escribe la tarea (entre 3 y 150 caracteres).'
  if (f.paso.trim().length < 3 || f.paso.trim().length > 200) e.paso = 'Describe el paso (entre 3 y 200 caracteres).'
  if (f.observacion.trim().length > 300) e.observacion = 'La observación admite hasta 300 caracteres.'
  return e
}

export function RecorridoCognitivo({ estado, dispatch }: Props) {
  const [form, setForm] = useState<Formulario>(VACIO)
  const [intento, setIntento] = useState(false)
  const errores = intento ? validar(form) : {}
  const conProblemas = estado.recorrido.filter(pasoConProblemas).length

  function guardar() {
    setIntento(true)
    if (Object.keys(validar(form)).length > 0) {
      enfocarPrimerError()
      return
    }
    dispatch({
      tipo: 'PASO_GUARDAR',
      paso: {
        id: crypto.randomUUID(),
        tarea: form.tarea.trim(),
        paso: form.paso.trim(),
        respuestas: form.respuestas,
        observacion: form.observacion.trim(),
      },
    })
    setForm({ ...VACIO, tarea: form.tarea })
    setIntento(false)
  }

  return (
    <div className="modulo__bloque">
      <section className="tarjeta" aria-labelledby="titulo-recorrido">
        <h2 id="titulo-recorrido">Recorrido cognitivo</h2>
        <p className="texto-suave">
          Divide una tarea en pasos y, para cada uno, responde las cuatro preguntas del método. Cada "No" es un problema
          de aprendizaje o de descubrimiento para quien usa el sistema por primera vez.
        </p>
        <p role="status" aria-live="polite">
          <strong>
            {estado.recorrido.length} {estado.recorrido.length === 1 ? 'paso' : 'pasos'} evaluados · {conProblemas} con
            problemas
          </strong>
        </p>
        {estado.recorrido.length === 0 ? (
          <p className="dashboard__vacio">Aún no hay pasos evaluados.</p>
        ) : (
          <div className="dashboard__tabla">
            <table>
              <thead>
                <tr>
                  <th scope="col">Tarea</th>
                  <th scope="col">Paso</th>
                  {PREGUNTAS_RECORRIDO.map((_, i) => (
                    <th key={i} scope="col">
                      P{i + 1}
                    </th>
                  ))}
                  <th scope="col">Observación</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {estado.recorrido.map((p) => (
                  <tr key={p.id}>
                    <th scope="row">{p.tarea}</th>
                    <td>{p.paso}</td>
                    {p.respuestas.map((r, i) => (
                      <td key={i}>{r ? 'Sí' : 'No'}</td>
                    ))}
                    <td>{p.observacion || '—'}</td>
                    <td>
                      <BotonIcono
                        icono="papelera"
                        ayuda="Eliminar"
                        peligro
                        etiqueta={`Eliminar el paso «${p.paso}»`}
                        onClick={() => {
                          if (window.confirm('¿Eliminar este paso?')) dispatch({ tipo: 'PASO_ELIMINAR', id: p.id })
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <ul className="texto-suave recorrido__leyenda">
          {PREGUNTAS_RECORRIDO.map((p, i) => (
            <li key={p}>
              <strong>P{i + 1}:</strong> {p}
            </li>
          ))}
        </ul>
      </section>

      <section className="tarjeta" aria-labelledby="titulo-form-recorrido">
        <h2 id="titulo-form-recorrido">Evaluar un paso</h2>
        <div className="rejilla rejilla--2">
          <Campo id="rc-tarea" etiqueta="Tarea" error={errores.tarea}>
            <input
              {...propsCampo('rc-tarea', errores.tarea)}
              value={form.tarea}
              onChange={(e) => setForm({ ...form, tarea: e.target.value })}
            />
          </Campo>
          <Campo id="rc-paso" etiqueta="Paso de la tarea" error={errores.paso}>
            <input
              {...propsCampo('rc-paso', errores.paso)}
              value={form.paso}
              onChange={(e) => setForm({ ...form, paso: e.target.value })}
            />
          </Campo>
        </div>
        {PREGUNTAS_RECORRIDO.map((pregunta, i) => (
          <Campo key={pregunta} id={`rc-p${i}`} etiqueta={`P${i + 1}. ${pregunta}`}>
            <select
              id={`rc-p${i}`}
              value={form.respuestas[i] ? 'si' : 'no'}
              onChange={(e) =>
                setForm({ ...form, respuestas: form.respuestas.map((r, j) => (j === i ? e.target.value === 'si' : r)) })
              }
            >
              <option value="si">Sí</option>
              <option value="no">No (hay un problema)</option>
            </select>
          </Campo>
        ))}
        <Campo id="rc-obs" etiqueta="Observación (opcional)" error={errores.observacion}>
          <textarea
            {...propsCampo('rc-obs', errores.observacion)}
            rows={2}
            value={form.observacion}
            onChange={(e) => setForm({ ...form, observacion: e.target.value })}
          />
        </Campo>
        <div className="modulo__acciones">
          <Boton variante="primario" onClick={guardar}>
            Agregar paso
          </Boton>
        </div>
      </section>
    </div>
  )
}
