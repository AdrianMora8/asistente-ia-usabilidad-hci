import { useState } from 'react'
import { Boton, Campo } from '../../components/ui'
import { enfocarPrimerError } from '../../lib/campo'
import { cociente, historiasPriorizadas, siguienteCodigoHistoria } from './estado'
import type { AccionScrum } from './estado'
import type { EstadoScrum, Historia } from './tipos'

interface Props {
  estado: EstadoScrum
  dispatch: (accion: AccionScrum) => void
}

interface Formulario {
  titulo: string
  businessValue: string
  storyPoints: string
  sprintId: string
}

const VACIO: Formulario = { titulo: '', businessValue: '5', storyPoints: '3', sprintId: '' }

function entero(texto: string, min: number, max: number): boolean {
  if (!/^\d+$/.test(texto.trim())) return false
  const n = Number(texto)
  return n >= min && n <= max
}

function validarHistoria(f: Formulario): Partial<Record<keyof Formulario, string>> {
  const errores: Partial<Record<keyof Formulario, string>> = {}
  const largo = f.titulo.trim().length
  if (largo < 5 || largo > 200) errores.titulo = 'Describe la historia (entre 5 y 200 caracteres).'
  if (!entero(f.businessValue, 1, 10)) errores.businessValue = 'Business Value: un número de 1 a 10.'
  if (!entero(f.storyPoints, 1, 21)) errores.storyPoints = 'Story Points: un número de 1 a 21.'
  return errores
}

export function Backlog({ estado, dispatch }: Props) {
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [form, setForm] = useState<Formulario>(VACIO)
  const [intento, setIntento] = useState(false)

  const ordenadas = historiasPriorizadas(estado.historias)
  const errores = intento ? validarHistoria(form) : {}
  const nombreSprint = (id: string | null) => estado.sprints.find((s) => s.id === id)?.nombre ?? 'Sin sprint'

  function cambiar<K extends keyof Formulario>(campo: K, valor: Formulario[K]) {
    setForm((actual) => ({ ...actual, [campo]: valor }))
  }

  function limpiar() {
    setForm(VACIO)
    setEditandoId(null)
    setIntento(false)
  }

  function editar(h: Historia) {
    setEditandoId(h.id)
    setIntento(false)
    setForm({
      titulo: h.titulo,
      businessValue: String(h.businessValue),
      storyPoints: String(h.storyPoints),
      sprintId: h.sprintId ?? '',
    })
  }

  function guardar() {
    setIntento(true)
    if (Object.keys(validarHistoria(form)).length > 0) {
      enfocarPrimerError()
      return
    }
    const existente = estado.historias.find((h) => h.id === editandoId)
    const codigo = existente?.codigo ?? siguienteCodigoHistoria(estado.historias)
    dispatch({
      tipo: 'HISTORIA_GUARDAR',
      historia: {
        id: existente?.id ?? codigo,
        codigo,
        titulo: form.titulo.trim(),
        businessValue: Number(form.businessValue),
        storyPoints: Number(form.storyPoints),
        sprintId: form.sprintId || null,
      },
    })
    limpiar()
  }

  function eliminar(h: Historia) {
    if (window.confirm(`¿Eliminar ${h.codigo} y sus tareas del tablero?`)) {
      dispatch({ tipo: 'HISTORIA_ELIMINAR', id: h.id })
      if (editandoId === h.id) limpiar()
    }
  }

  return (
    <div className="scrum__bloque">
      <section className="tarjeta" aria-labelledby="titulo-backlog">
        <h2 id="titulo-backlog">Product Backlog</h2>
        <p className="texto-suave">
          Ordenado por Cociente de Decisión = Business Value / Story Points (mayor primero).
        </p>
        <div className="dashboard__tabla">
          <table>
            <thead>
              <tr>
                <th scope="col">Código</th>
                <th scope="col">Historia</th>
                <th scope="col">BV</th>
                <th scope="col">SP</th>
                <th scope="col">Cociente</th>
                <th scope="col">Sprint</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ordenadas.map((h) => (
                <tr key={h.id}>
                  <th scope="row">{h.codigo}</th>
                  <td>{h.titulo}</td>
                  <td>{h.businessValue}</td>
                  <td>{h.storyPoints}</td>
                  <td>{cociente(h).toFixed(2)}</td>
                  <td>{nombreSprint(h.sprintId)}</td>
                  <td className="scrum__acciones-fila">
                    <Boton onClick={() => editar(h)} aria-label={`Editar ${h.codigo}`}>
                      Editar
                    </Boton>
                    <Boton onClick={() => eliminar(h)} aria-label={`Eliminar ${h.codigo}`}>
                      Eliminar
                    </Boton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="tarjeta" aria-labelledby="titulo-form-historia">
        <h2 id="titulo-form-historia">{editandoId ? `Editar ${editandoId}` : 'Nueva historia de usuario'}</h2>
        <Campo id="hu-titulo" etiqueta="Historia de usuario" error={errores.titulo}>
          <textarea
            id="hu-titulo"
            rows={2}
            value={form.titulo}
            aria-invalid={errores.titulo ? true : undefined}
            onChange={(e) => cambiar('titulo', e.target.value)}
          />
        </Campo>
        <div className="rejilla rejilla--3">
          <Campo id="hu-bv" etiqueta="Business Value (1–10)" error={errores.businessValue}>
            <input
              id="hu-bv"
              inputMode="numeric"
              value={form.businessValue}
              aria-invalid={errores.businessValue ? true : undefined}
              onChange={(e) => cambiar('businessValue', e.target.value)}
            />
          </Campo>
          <Campo id="hu-sp" etiqueta="Story Points (1–21)" error={errores.storyPoints}>
            <input
              id="hu-sp"
              inputMode="numeric"
              value={form.storyPoints}
              aria-invalid={errores.storyPoints ? true : undefined}
              onChange={(e) => cambiar('storyPoints', e.target.value)}
            />
          </Campo>
          <Campo id="hu-sprint" etiqueta="Sprint">
            <select id="hu-sprint" value={form.sprintId} onChange={(e) => cambiar('sprintId', e.target.value)}>
              <option value="">Sin sprint</option>
              {estado.sprints.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre}
                </option>
              ))}
            </select>
          </Campo>
        </div>
        <div className="scrum__acciones">
          <Boton variante="primario" onClick={guardar}>
            {editandoId ? 'Guardar cambios' : 'Agregar historia'}
          </Boton>
          {editandoId ? <Boton onClick={limpiar}>Cancelar</Boton> : null}
        </div>
      </section>
    </div>
  )
}
