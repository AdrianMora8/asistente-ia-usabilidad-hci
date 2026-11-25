import { useState } from 'react'
import { Boton, Campo } from '../../components/ui'
import type { AccionScrum } from './estado'
import type { EstadoScrum, Retrospectiva as Retro } from './tipos'

interface Props {
  estado: EstadoScrum
  dispatch: (accion: AccionScrum) => void
}

const aLineas = (lista: string[]) => lista.join('\n')
const deLineas = (texto: string) =>
  texto
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '')

function vacia(sprintId: string): Retro {
  return { sprintId, bien: [], mal: [], acuerdos: [], borrador: false }
}

function FormularioRetro({ estado, dispatch, sprintId }: Props & { sprintId: string }) {
  const retro = estado.retros.find((r) => r.sprintId === sprintId) ?? vacia(sprintId)
  const [bien, setBien] = useState(aLineas(retro.bien))
  const [mal, setMal] = useState(aLineas(retro.mal))
  const [acuerdos, setAcuerdos] = useState(aLineas(retro.acuerdos))
  const [guardada, setGuardada] = useState(false)

  function guardar() {
    dispatch({
      tipo: 'RETRO_GUARDAR',
      retro: { sprintId, bien: deLineas(bien), mal: deLineas(mal), acuerdos: deLineas(acuerdos), borrador: false },
    })
    setGuardada(true)
  }

  function alEditar(setter: (valor: string) => void) {
    return (valor: string) => {
      setter(valor)
      setGuardada(false)
    }
  }

  return (
    <>
      {retro.borrador ? (
        <p className="aviso" role="note">
          Borrador armado con datos verificables del historial de Git. El equipo debe revisarlo y editarlo
          antes de entregarlo.
        </p>
      ) : null}
      <p className="texto-suave">Escribe una idea por línea.</p>
      <Campo id="retro-bien" etiqueta="¿Qué salió bien?">
        <textarea id="retro-bien" rows={4} value={bien} onChange={(e) => alEditar(setBien)(e.target.value)} />
      </Campo>
      <Campo id="retro-mal" etiqueta="¿Qué salió mal?">
        <textarea id="retro-mal" rows={4} value={mal} onChange={(e) => alEditar(setMal)(e.target.value)} />
      </Campo>
      <Campo id="retro-acuerdos" etiqueta="Acuerdos para el siguiente sprint">
        <textarea
          id="retro-acuerdos"
          rows={4}
          value={acuerdos}
          onChange={(e) => alEditar(setAcuerdos)(e.target.value)}
        />
      </Campo>
      <div className="scrum__acciones">
        <Boton variante="primario" onClick={guardar}>
          Guardar retrospectiva
        </Boton>
        <span role="status" aria-live="polite" className="texto-suave">
          {guardada ? 'Retrospectiva guardada.' : ''}
        </span>
      </div>
    </>
  )
}

export function Retrospectiva({ estado, dispatch }: Props) {
  const [sprintId, setSprintId] = useState(
    () => (estado.sprints.find((s) => s.estado === 'en_curso') ?? estado.sprints[0]).id,
  )
  const sprint = estado.sprints.find((s) => s.id === sprintId) ?? estado.sprints[0]

  return (
    <section className="tarjeta" aria-labelledby="titulo-retro">
      <h2 id="titulo-retro">Retrospectiva y revisión del sprint</h2>
      <Campo id="retro-sprint" etiqueta="Sprint">
        <select id="retro-sprint" value={sprint.id} onChange={(e) => setSprintId(e.target.value)}>
          {estado.sprints.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre}
            </option>
          ))}
        </select>
      </Campo>
      <FormularioRetro key={sprint.id} estado={estado} dispatch={dispatch} sprintId={sprint.id} />
    </section>
  )
}
