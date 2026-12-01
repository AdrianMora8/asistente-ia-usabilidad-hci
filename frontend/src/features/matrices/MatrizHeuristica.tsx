import { useState } from 'react'
import { Boton, BotonIcono, Campo } from '../../components/ui'
import { enfocarPrimerError, propsCampo } from '../../lib/campo'
import { claseSeveridad, ETIQUETA_SEVERIDAD, HEURISTICAS } from './datos'
import type { NivelSeveridad } from './datos'
import { resumenHeuristica } from './estado'
import type { AccionMatrices, EstadoMatrices, HallazgoHeuristico } from './estado'

interface Props {
  estado: EstadoMatrices
  dispatch: (accion: AccionMatrices) => void
}

interface Formulario {
  heuristica: string
  pantalla: string
  problema: string
  severidad: string
  evidencia: string
  mejora: string
}

const VACIO: Formulario = { heuristica: '1', pantalla: '', problema: '', severidad: '2', evidencia: '', mejora: '' }

function validar(f: Formulario): Partial<Record<keyof Formulario, string>> {
  const e: Partial<Record<keyof Formulario, string>> = {}
  const problema = f.problema.trim().length
  if (problema < 3 || problema > 400) e.problema = 'Describe el problema (entre 3 y 400 caracteres).'
  if (f.pantalla.trim().length > 100) e.pantalla = 'La pantalla admite hasta 100 caracteres.'
  if (f.evidencia.trim().length > 200) e.evidencia = 'La evidencia admite hasta 200 caracteres.'
  if (f.mejora.trim().length > 400) e.mejora = 'La mejora admite hasta 400 caracteres.'
  return e
}

export function MatrizHeuristica({ estado, dispatch }: Props) {
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [form, setForm] = useState<Formulario>(VACIO)
  const [intento, setIntento] = useState(false)
  const errores = intento ? validar(form) : {}
  const resumen = resumenHeuristica(estado.heuristica)
  const ordenados = [...estado.heuristica].sort((a, b) => b.severidad - a.severidad)

  function cambiar<K extends keyof Formulario>(campo: K, valor: Formulario[K]) {
    setForm((actual) => ({ ...actual, [campo]: valor }))
  }

  function limpiar() {
    setForm(VACIO)
    setEditandoId(null)
    setIntento(false)
  }

  function editar(h: HallazgoHeuristico) {
    setEditandoId(h.id)
    setIntento(false)
    setForm({
      heuristica: String(h.heuristica),
      pantalla: h.pantalla,
      problema: h.problema,
      severidad: String(h.severidad),
      evidencia: h.evidencia,
      mejora: h.mejora,
    })
  }

  function guardar() {
    setIntento(true)
    if (Object.keys(validar(form)).length > 0) {
      enfocarPrimerError()
      return
    }
    dispatch({
      tipo: 'HALLAZGO_GUARDAR',
      hallazgo: {
        id: editandoId ?? crypto.randomUUID(),
        heuristica: Number(form.heuristica),
        pantalla: form.pantalla.trim(),
        problema: form.problema.trim(),
        severidad: Number(form.severidad) as NivelSeveridad,
        evidencia: form.evidencia.trim(),
        mejora: form.mejora.trim(),
      },
    })
    limpiar()
  }

  return (
    <div className="modulo__bloque">
      <section className="tarjeta" aria-labelledby="titulo-matriz-heuristica">
        <h2 id="titulo-matriz-heuristica">Matriz de evaluación heurística (Nielsen)</h2>
        <p className="texto-suave">
          Recorre el sistema y registra cada problema bajo la heurística que viola. Severidad de 0 a 4: 1 cosmético, 2
          menor, 3 mayor, 4 catastrófico.
        </p>
        <div className="dashboard__tabla">
          <table>
            <thead>
              <tr>
                <th scope="col">Heurística</th>
                <th scope="col">Problemas</th>
                <th scope="col">Severidad máxima</th>
                <th scope="col">Severidad promedio</th>
              </tr>
            </thead>
            <tbody>
              {resumen.map((f) => (
                <tr key={f.id}>
                  <th scope="row">
                    H{f.id} · {f.nombre}
                  </th>
                  <td>{f.problemas}</td>
                  <td>
                    {f.severidadMaxima === null ? (
                      '—'
                    ) : (
                      <span className={`chip ${claseSeveridad(f.severidadMaxima)}`}>
                        {ETIQUETA_SEVERIDAD[f.severidadMaxima as NivelSeveridad]}
                      </span>
                    )}
                  </td>
                  <td>{f.severidadPromedio ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="tarjeta" aria-labelledby="titulo-hallazgos-heuristicos">
        <h2 id="titulo-hallazgos-heuristicos">Problemas encontrados ({estado.heuristica.length})</h2>
        {ordenados.length === 0 ? (
          <p className="dashboard__vacio">Aún no hay problemas registrados.</p>
        ) : (
          <div className="dashboard__tabla">
            <table>
              <thead>
                <tr>
                  <th scope="col">Heurística</th>
                  <th scope="col">Pantalla</th>
                  <th scope="col">Problema</th>
                  <th scope="col">Severidad</th>
                  <th scope="col">Mejora propuesta</th>
                  <th scope="col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {ordenados.map((h) => (
                  <tr key={h.id}>
                    <th scope="row">H{h.heuristica}</th>
                    <td>{h.pantalla || '—'}</td>
                    <td>
                      {h.problema}
                      {h.evidencia ? <span className="texto-suave"> · Evidencia: {h.evidencia}</span> : null}
                    </td>
                    <td>
                      <span className={`chip ${claseSeveridad(h.severidad)}`}>{ETIQUETA_SEVERIDAD[h.severidad]}</span>
                    </td>
                    <td>{h.mejora || '—'}</td>
                    <td>
                      <div className="modulo__acciones-fila">
                      <BotonIcono
                        icono="editar"
                        ayuda="Editar"
                        etiqueta={`Editar el problema de H${h.heuristica}: ${h.problema}`}
                        onClick={() => editar(h)}
                      />
                      <BotonIcono
                        icono="papelera"
                        ayuda="Eliminar"
                        peligro
                        etiqueta={`Eliminar el problema de H${h.heuristica}: ${h.problema}`}
                        onClick={() => {
                          if (window.confirm('¿Eliminar este problema?')) dispatch({ tipo: 'HALLAZGO_ELIMINAR', id: h.id })
                          if (editandoId === h.id) limpiar()
                        }}
                      />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="tarjeta" aria-labelledby="titulo-form-heuristica">
        <h2 id="titulo-form-heuristica">{editandoId ? 'Editar problema' : 'Registrar un problema'}</h2>
        <div className="rejilla rejilla--2">
          <Campo id="mh-heuristica" etiqueta="Heurística violada">
            <select id="mh-heuristica" value={form.heuristica} onChange={(e) => cambiar('heuristica', e.target.value)}>
              {HEURISTICAS.map((h) => (
                <option key={h.id} value={h.id}>
                  H{h.id} · {h.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id="mh-severidad" etiqueta="Severidad">
            <select id="mh-severidad" value={form.severidad} onChange={(e) => cambiar('severidad', e.target.value)}>
              {(Object.keys(ETIQUETA_SEVERIDAD) as unknown as NivelSeveridad[]).map((n) => (
                <option key={n} value={n}>
                  {ETIQUETA_SEVERIDAD[n]}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        <p className="texto-suave">{HEURISTICAS.find((h) => String(h.id) === form.heuristica)?.pregunta}</p>
        <Campo id="mh-pantalla" etiqueta="Pantalla o sección (opcional)" error={errores.pantalla}>
          <input
            {...propsCampo('mh-pantalla', errores.pantalla)}
            value={form.pantalla}
            onChange={(e) => cambiar('pantalla', e.target.value)}
          />
        </Campo>
        <Campo id="mh-problema" etiqueta="Problema encontrado" error={errores.problema}>
          <textarea
            {...propsCampo('mh-problema', errores.problema)}
            rows={2}
            value={form.problema}
            onChange={(e) => cambiar('problema', e.target.value)}
          />
        </Campo>
        <Campo id="mh-evidencia" etiqueta="Evidencia (opcional)" error={errores.evidencia}>
          <input
            {...propsCampo('mh-evidencia', errores.evidencia)}
            value={form.evidencia}
            onChange={(e) => cambiar('evidencia', e.target.value)}
          />
        </Campo>
        <Campo id="mh-mejora" etiqueta="Mejora propuesta (opcional)" error={errores.mejora}>
          <textarea
            {...propsCampo('mh-mejora', errores.mejora)}
            rows={2}
            value={form.mejora}
            onChange={(e) => cambiar('mejora', e.target.value)}
          />
        </Campo>
        <div className="modulo__acciones">
          <Boton variante="primario" onClick={guardar}>
            {editandoId ? 'Guardar cambios' : 'Agregar problema'}
          </Boton>
          {editandoId ? <Boton onClick={limpiar}>Cancelar</Boton> : null}
        </div>
      </section>
    </div>
  )
}
