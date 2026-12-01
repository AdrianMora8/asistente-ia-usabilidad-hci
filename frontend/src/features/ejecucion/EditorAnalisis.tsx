import { useState } from 'react'
import { Boton, Campo } from '../../components/ui'
import { propsCampo } from '../../lib/campo'
import { ETIQUETA_NIVEL } from '../../lib/etiquetas'
import { copiarEditable } from '../../state/sesion'
import type { AnalisisEditable, Nivel } from '../../types/contrato'

interface Props {
  inicial: AnalisisEditable
  onGuardar: (edicion: AnalisisEditable) => void
  onCancelar: () => void
}

interface ErroresEditor {
  historia?: string
  criterios?: string
  tareas?: string
  recomendacion?: string
}

export function EditorAnalisis({ inicial, onGuardar, onCancelar }: Props) {
  const [borrador, setBorrador] = useState<AnalisisEditable>(() => copiarEditable(inicial))
  const [errores, setErrores] = useState<ErroresEditor>({})

  function guardar() {
    const limpio: AnalisisEditable = {
      ...borrador,
      historiaUsuario: borrador.historiaUsuario.trim(),
      criteriosAceptacion: borrador.criteriosAceptacion.map((c) => c.trim()).filter(Boolean),
      tareasTecnicas: borrador.tareasTecnicas.map((t) => t.trim()).filter(Boolean),
      recomendacion: borrador.recomendacion.trim(),
    }
    const nuevos: ErroresEditor = {}
    if (!limpio.historiaUsuario) nuevos.historia = 'Escribe la historia de usuario.'
    if (limpio.criteriosAceptacion.length === 0) {
      nuevos.criterios = 'Agrega al menos un criterio de aceptación.'
    }
    if (limpio.tareasTecnicas.length === 0) nuevos.tareas = 'Agrega al menos una tarea técnica.'
    if (!limpio.recomendacion) nuevos.recomendacion = 'Escribe la recomendación.'
    setErrores(nuevos)
    if (Object.keys(nuevos).length === 0) onGuardar(limpio)
  }

  function cambiarCriterio(indice: number, valor: string) {
    setBorrador((b) => ({
      ...b,
      criteriosAceptacion: b.criteriosAceptacion.map((c, i) => (i === indice ? valor : c)),
    }))
  }

  function cambiarTarea(indice: number, valor: string) {
    setBorrador((b) => ({
      ...b,
      tareasTecnicas: b.tareasTecnicas.map((t, i) => (i === indice ? valor : t)),
    }))
  }

  return (
    <section className="bloque bloque--editor" aria-label="Editando análisis">
      <header className="bloque__cabecera">
        <span className="bloque__etiqueta">Editando</span>
      </header>

      <Campo id="ed-historia" etiqueta="Historia de usuario" error={errores.historia}>
        <textarea
          {...propsCampo('ed-historia', errores.historia)}
          rows={3}
          value={borrador.historiaUsuario}
          onChange={(e) => setBorrador({ ...borrador, historiaUsuario: e.target.value })}
        />
      </Campo>

      <fieldset className="grupo-criterios">
        <legend>Criterios de aceptación</legend>
        {borrador.criteriosAceptacion.map((criterio, i) => (
          <div key={i} className="fila-editable">
            <input
              aria-label={`Criterio ${i + 1}`}
              value={criterio}
              onChange={(e) => cambiarCriterio(i, e.target.value)}
            />
            <Boton
              aria-label={`Quitar criterio ${i + 1}`}
              onClick={() =>
                setBorrador({
                  ...borrador,
                  criteriosAceptacion: borrador.criteriosAceptacion.filter((_, j) => j !== i),
                })
              }
            >
              Quitar
            </Boton>
          </div>
        ))}
        {errores.criterios ? (
          <p className="campo__error" role="alert">
            {errores.criterios}
          </p>
        ) : null}
        <Boton
          onClick={() =>
            setBorrador({ ...borrador, criteriosAceptacion: [...borrador.criteriosAceptacion, ''] })
          }
        >
          + Agregar criterio
        </Boton>
      </fieldset>

      <fieldset className="grupo-criterios">
        <legend>Tareas técnicas</legend>
        {borrador.tareasTecnicas.map((tarea, i) => (
          <div key={i} className="fila-editable">
            <input
              aria-label={`Tarea técnica ${i + 1}`}
              value={tarea}
              onChange={(e) => cambiarTarea(i, e.target.value)}
            />
            <Boton
              aria-label={`Quitar tarea técnica ${i + 1}`}
              onClick={() =>
                setBorrador({
                  ...borrador,
                  tareasTecnicas: borrador.tareasTecnicas.filter((_, j) => j !== i),
                })
              }
            >
              Quitar
            </Boton>
          </div>
        ))}
        {errores.tareas ? (
          <p className="campo__error" role="alert">
            {errores.tareas}
          </p>
        ) : null}
        <Boton
          onClick={() => setBorrador({ ...borrador, tareasTecnicas: [...borrador.tareasTecnicas, ''] })}
        >
          + Agregar tarea técnica
        </Boton>
      </fieldset>

      <div className="rejilla rejilla--2">
        <Campo id="ed-severidad" etiqueta="Severidad">
          <select
            id="ed-severidad"
            value={borrador.severidad}
            onChange={(e) => setBorrador({ ...borrador, severidad: e.target.value as Nivel })}
          >
            {(Object.keys(ETIQUETA_NIVEL) as Nivel[]).map((n) => (
              <option key={n} value={n}>
                {ETIQUETA_NIVEL[n]}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="ed-prioridad" etiqueta="Prioridad">
          <select
            id="ed-prioridad"
            value={borrador.prioridad}
            onChange={(e) => setBorrador({ ...borrador, prioridad: e.target.value as Nivel })}
          >
            {(Object.keys(ETIQUETA_NIVEL) as Nivel[]).map((n) => (
              <option key={n} value={n}>
                {ETIQUETA_NIVEL[n]}
              </option>
            ))}
          </select>
        </Campo>
      </div>

      <Campo id="ed-recomendacion" etiqueta="Recomendación" error={errores.recomendacion}>
        <textarea
          {...propsCampo('ed-recomendacion', errores.recomendacion)}
          rows={2}
          value={borrador.recomendacion}
          onChange={(e) => setBorrador({ ...borrador, recomendacion: e.target.value })}
        />
      </Campo>

      <div className="bloque__acciones">
        <Boton onClick={onCancelar}>Cancelar</Boton>
        <Boton variante="primario" onClick={guardar}>
          Guardar cambios
        </Boton>
      </div>
    </section>
  )
}
