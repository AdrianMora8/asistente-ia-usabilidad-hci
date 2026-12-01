import { useEffect, useRef, useState } from 'react'
import { Boton, BotonIcono, Campo } from '../../components/ui'
import { enfocarPrimerError, propsCampo } from '../../lib/campo'
import { claseSeveridad, ETIQUETA_SEVERIDAD, HEURISTICAS } from './datos'
import type { NivelSeveridad } from './datos'
import { resumenHeuristica } from './estado'
import type { AccionMatrices, EstadoMatrices, HallazgoHeuristico } from './estado'
import { idHallazgoDe, importables } from './desdeObservacion'
import type { BorradorHallazgo } from './desdeObservacion'
import type { Observacion, Tarea } from '../../types/contrato'

interface Props {
  estado: EstadoMatrices
  dispatch: (accion: AccionMatrices) => void
  /** Problema de una observación que se pasó a la matriz: llega como borrador para confirmar. */
  borrador?: BorradorHallazgo | null
  /** Observaciones y tareas de la sesión, para traer sus problemas a la matriz. */
  observaciones?: Observacion[]
  tareas?: Tarea[]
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

function formularioDesde(b: BorradorHallazgo): Formulario {
  return {
    heuristica: String(b.heuristica),
    pantalla: b.pantalla,
    problema: b.problema,
    severidad: String(b.severidad),
    evidencia: b.evidencia,
    mejora: b.mejora,
  }
}

export function MatrizHeuristica({ estado, dispatch, borrador = null, observaciones = [], tareas = [] }: Props) {
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [form, setForm] = useState<Formulario>(() => (borrador ? formularioDesde(borrador) : VACIO))
  const [avisoBorrador, setAvisoBorrador] = useState<BorradorHallazgo | null>(borrador)
  const seccionForm = useRef<HTMLElement>(null)

  // Si llegó un borrador desde una observación, se lleva el foco al formulario para revisarlo.
  useEffect(() => {
    if (borrador) {
      seccionForm.current?.scrollIntoView?.({ block: 'start' })
      document.getElementById('mh-heuristica')?.focus()
    }
  }, [borrador])
  const [intento, setIntento] = useState(false)
  const errores = intento ? validar(form) : {}
  const resumen = resumenHeuristica(estado.heuristica)
  const pendientes = importables(
    observaciones,
    tareas,
    estado.heuristica.map((h) => h.id),
  )
  const [traidos, setTraidos] = useState<number | null>(null)

  function traerDeObservaciones() {
    for (const { observacionId, borrador: b } of pendientes.listas) {
      dispatch({
        tipo: 'HALLAZGO_GUARDAR',
        hallazgo: {
          id: idHallazgoDe(observacionId),
          heuristica: b.heuristica,
          pantalla: b.pantalla,
          problema: b.problema,
          severidad: b.severidad,
          evidencia: b.evidencia,
          mejora: b.mejora,
        },
      })
    }
    setTraidos(pendientes.listas.length)
  }
  const ordenados = [...estado.heuristica].sort((a, b) => b.severidad - a.severidad)

  function cambiar<K extends keyof Formulario>(campo: K, valor: Formulario[K]) {
    setForm((actual) => ({ ...actual, [campo]: valor }))
  }

  function limpiar() {
    setForm(VACIO)
    setEditandoId(null)
    setIntento(false)
    setAvisoBorrador(null)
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

        <div className="importar">
          <p className="importar__texto">
            <strong>Atajo:</strong> los problemas que salieron de las observaciones se pueden traer a la matriz con su
            heurística sugerida (por palabras del comentario). Revísalos después en la tabla.
          </p>
          {pendientes.listas.length > 0 ? (
            <Boton variante="ia" onClick={traerDeObservaciones}>
              Traer {pendientes.listas.length} {pendientes.listas.length === 1 ? 'problema' : 'problemas'} de las observaciones
            </Boton>
          ) : (
            <p className="texto-suave">
              {observaciones.length === 0
                ? 'Aún no hay observaciones: regístralas en el módulo Asistente IA.'
                : 'No hay problemas pendientes por traer.'}
            </p>
          )}
          {pendientes.sinHeuristica > 0 ? (
            <p className="texto-suave">
              {pendientes.sinHeuristica}{' '}
              {pendientes.sinHeuristica === 1 ? 'observación no permite' : 'observaciones no permiten'} sugerir una
              heurística: pásalas una por una con el botón «Pasar a la matriz heurística» de cada observación.
            </p>
          ) : null}
          <p className="texto-suave" role="status" aria-live="polite">
            {traidos === null ? '' : `Se trajeron ${traidos} ${traidos === 1 ? 'problema' : 'problemas'} a la matriz.`}
          </p>
        </div>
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

      <section className="tarjeta" aria-labelledby="titulo-form-heuristica" ref={seccionForm}>
        <h2 id="titulo-form-heuristica">{editandoId ? 'Editar problema' : 'Registrar un problema'}</h2>
        {avisoBorrador ? (
          <p className="aviso" role="note">
            Borrador tomado de la observación <strong>{avisoBorrador.origen}</strong>.{' '}
            {avisoBorrador.heuristicaSugerida
              ? 'La heurística se sugirió por las palabras del comentario: confírmala o cámbiala. '
              : 'No se pudo sugerir una heurística: elige la que corresponda. '}
            Revisa la severidad y la mejora antes de agregar.
          </p>
        ) : null}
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
