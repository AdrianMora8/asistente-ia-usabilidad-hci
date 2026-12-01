import { useState } from 'react'
import { useSesion } from '../../state/useSesion'
import { Boton, Campo } from '../../components/ui'
import { enfocarPrimerError, propsCampo } from '../../lib/campo'
import { ESCALA_SATISFACCION } from '../../lib/etiquetas'
import { hayErrores, validarObservacion } from '../../lib/validacion'
import type { FormularioObservacion as Formulario } from '../../lib/validacion'
import type { DatosObservacion } from '../../state/sesion'
import type { Observacion, Resultado, VersionEvaluada } from '../../types/contrato'

/** Opciones del formulario: responden a la pregunta «¿completó la tarea?». Los valores guardados no cambian. */
const OPCION_RESULTADO: Record<Resultado, string> = {
  si: 'Sí, sin ayuda',
  con_ayuda: 'Sí, con ayuda',
  no: 'No la completó',
}

const VACIO: Formulario = {
  participanteId: '',
  tareaId: '',
  resultado: '',
  tiempoSegundos: '',
  numeroErrores: '',
  satisfaccion: '',
  version: 'inicial',
  comentario: '',
  problemaDetectado: '',
}

function aFormulario(o: Observacion): Formulario {
  return {
    participanteId: o.participanteId,
    tareaId: o.tareaId,
    resultado: o.resultado,
    tiempoSegundos: String(o.tiempoSegundos),
    numeroErrores: String(o.numeroErrores),
    satisfaccion: o.satisfaccion === undefined ? '' : String(o.satisfaccion),
    version: o.version ?? 'final',
    comentario: o.comentario,
    problemaDetectado: o.problemaDetectado ?? '',
  }
}

function aDatos(form: Formulario, original?: Observacion): DatosObservacion {
  return {
    participanteId: form.participanteId,
    tareaId: form.tareaId,
    resultado: form.resultado as Resultado,
    tiempoSegundos: Number(form.tiempoSegundos),
    numeroErrores: Number(form.numeroErrores),
    satisfaccion: Number(form.satisfaccion),
    // Una observación antigua sin versión equivale a la final: no cuenta como cambio.
    version: original && original.version === undefined && form.version === 'final' ? undefined : form.version,
    comentario: form.comentario.trim(),
    problemaDetectado: form.problemaDetectado.trim() || undefined,
  }
}

interface Props {
  /** Si se indica, el formulario edita esa observación en lugar de crear una nueva. */
  observacion?: Observacion
  onTerminar?: () => void
}

export function FormularioObservacion({ observacion, onTerminar }: Props) {
  const { estado, dispatch } = useSesion()
  const { participantes, tareas } = estado.sesion
  // Una observación nueva hereda la versión de la última registrada, para no cambiarla sin querer.
  const ultima = estado.sesion.observaciones[estado.sesion.observaciones.length - 1]
  const [form, setForm] = useState<Formulario>(() =>
    observacion ? aFormulario(observacion) : { ...VACIO, version: ultima?.version ?? 'inicial' },
  )
  const [intento, setIntento] = useState(false)

  const errores = intento ? validarObservacion(form) : {}

  function cambiar<K extends keyof Formulario>(campo: K, valor: Formulario[K]) {
    setForm((actual) => ({ ...actual, [campo]: valor }))
  }

  function guardar() {
    setIntento(true)
    if (hayErrores(validarObservacion(form))) {
      enfocarPrimerError()
      return
    }
    const datos = aDatos(form, observacion)
    if (observacion) {
      const cambio = (Object.keys(datos) as (keyof DatosObservacion)[]).some(
        (campo) => observacion[campo] !== datos[campo],
      )
      if (
        cambio &&
        observacion.estado !== 'capturada' &&
        !window.confirm('Al cambiar los datos se descarta el análisis actual y tendrás que volver a analizar. ¿Continuar?')
      ) {
        return
      }
      dispatch({ tipo: 'EDITAR_OBSERVACION', id: observacion.id, datos })
      onTerminar?.()
      return
    }
    dispatch({
      tipo: 'AGREGAR_OBSERVACION',
      observacion: { id: crypto.randomUUID(), ...datos, estado: 'capturada', modificado: false, creadaEn: new Date().toISOString() },
    })
    setForm({ ...VACIO, version: form.version })
    setIntento(false)
  }

  return (
    <section className="tarjeta" aria-labelledby="titulo-form">
      <h2 id="titulo-form">
        {observacion ? `Editar observación ${observacion.participanteId} · ${observacion.tareaId}` : 'Nueva observación'}
      </h2>
      <div className="rejilla rejilla--2">
        <Campo id="obs-participante" etiqueta="Participante" error={errores.participanteId}>
          <select
            {...propsCampo('obs-participante', errores.participanteId)}
            value={form.participanteId}
            onChange={(e) => cambiar('participanteId', e.target.value)}
          >
            <option value="">Selecciona…</option>
            {participantes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} — {p.perfil}
              </option>
            ))}
          </select>
        </Campo>
        <Campo id="obs-tarea" etiqueta="Tarea" error={errores.tareaId}>
          <select
            {...propsCampo('obs-tarea', errores.tareaId)}
            value={form.tareaId}
            onChange={(e) => cambiar('tareaId', e.target.value)}
          >
            <option value="">Selecciona…</option>
            {tareas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.id} — {t.descripcion}
              </option>
            ))}
          </select>
        </Campo>
      </div>

      <fieldset className="grupo-radio">
        <legend>¿El participante completó la tarea?</legend>
        <div className="grupo-radio__opciones">
          {(Object.keys(OPCION_RESULTADO) as Resultado[]).map((valor) => (
            <label key={valor} className="radio">
              <input
                type="radio"
                name="resultado"
                value={valor}
                checked={form.resultado === valor}
                onChange={() => cambiar('resultado', valor)}
              />
              {OPCION_RESULTADO[valor]}
            </label>
          ))}
        </div>
        <p className="campo__ayuda">Elige «Sí, con ayuda» si necesitó una pista del observador.</p>
        {errores.resultado ? (
          <p className="campo__error" role="alert">
            {errores.resultado}
          </p>
        ) : null}
      </fieldset>

      <Campo
        id="obs-version"
        etiqueta="Versión del sistema evaluada"
        ayuda="Sirve para comparar la versión inicial con la final."
      >
        <select
          id="obs-version"
          value={form.version}
          onChange={(e) => cambiar('version', e.target.value as VersionEvaluada)}
        >
          <option value="inicial">Versión inicial</option>
          <option value="final">Versión final</option>
        </select>
      </Campo>

      <div className="rejilla rejilla--2">
        <Campo id="obs-tiempo" etiqueta="Tiempo (segundos)" error={errores.tiempoSegundos}>
          <input
            {...propsCampo('obs-tiempo', errores.tiempoSegundos)}
            inputMode="numeric"
            value={form.tiempoSegundos}
            onChange={(e) => cambiar('tiempoSegundos', e.target.value)}
          />
        </Campo>
        <Campo id="obs-errores" etiqueta="Errores" error={errores.numeroErrores}>
          <input
            {...propsCampo('obs-errores', errores.numeroErrores)}
            inputMode="numeric"
            value={form.numeroErrores}
            onChange={(e) => cambiar('numeroErrores', e.target.value)}
          />
        </Campo>
      </div>

      <fieldset className="grupo-radio">
        <legend>Satisfacción del participante (1 = muy baja, 5 = muy alta)</legend>
        <div className="grupo-radio__opciones">
          {ESCALA_SATISFACCION.map((valor) => (
            <label key={valor} className="radio">
              <input
                type="radio"
                name="satisfaccion"
                value={valor}
                checked={form.satisfaccion === String(valor)}
                onChange={() => cambiar('satisfaccion', String(valor))}
              />
              {valor}
            </label>
          ))}
        </div>
        {errores.satisfaccion ? (
          <p className="campo__error" role="alert">
            {errores.satisfaccion}
          </p>
        ) : null}
      </fieldset>

      <Campo id="obs-comentario" etiqueta="Comentario clave" error={errores.comentario}>
        <textarea
          {...propsCampo('obs-comentario', errores.comentario)}
          rows={3}
          value={form.comentario}
          onChange={(e) => cambiar('comentario', e.target.value)}
        />
      </Campo>
      <Campo id="obs-problema" etiqueta="Problema detectado (opcional)">
        <input
          id="obs-problema"
          value={form.problemaDetectado}
          onChange={(e) => cambiar('problemaDetectado', e.target.value)}
        />
      </Campo>

      <div className="modulo__acciones">
        <Boton variante="primario" onClick={guardar}>
          {observacion ? 'Guardar cambios' : 'Guardar observación'}
        </Boton>
        {observacion ? <Boton onClick={onTerminar}>Cancelar</Boton> : null}
      </div>
    </section>
  )
}
