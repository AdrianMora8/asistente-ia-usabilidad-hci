import { useState } from 'react'
import { useSesion } from '../../state/useSesion'
import { Boton, Campo } from '../../components/ui'
import { enfocarPrimerError, propsCampo } from '../../lib/campo'
import { ESCALA_SATISFACCION, ETIQUETA_RESULTADO } from '../../lib/etiquetas'
import { hayErrores, validarObservacion } from '../../lib/validacion'
import type { FormularioObservacion as Formulario } from '../../lib/validacion'
import type { Observacion, Resultado } from '../../types/contrato'

const VACIO: Formulario = {
  participanteId: '',
  tareaId: '',
  resultado: '',
  tiempoSegundos: '',
  numeroErrores: '',
  satisfaccion: '',
  comentario: '',
  problemaDetectado: '',
}

export function FormularioObservacion() {
  const { estado, dispatch } = useSesion()
  const { participantes, tareas } = estado.sesion
  const [form, setForm] = useState<Formulario>(VACIO)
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
    const observacion: Observacion = {
      id: crypto.randomUUID(),
      participanteId: form.participanteId,
      tareaId: form.tareaId,
      resultado: form.resultado as Resultado,
      tiempoSegundos: Number(form.tiempoSegundos),
      numeroErrores: Number(form.numeroErrores),
      satisfaccion: Number(form.satisfaccion),
      comentario: form.comentario.trim(),
      problemaDetectado: form.problemaDetectado.trim() || undefined,
      estado: 'capturada',
      modificado: false,
      creadaEn: new Date().toISOString(),
    }
    dispatch({ tipo: 'AGREGAR_OBSERVACION', observacion })
    setForm(VACIO)
    setIntento(false)
  }

  return (
    <section className="tarjeta" aria-labelledby="titulo-form">
      <h2 id="titulo-form">Nueva observación</h2>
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
        <legend>Resultado de la tarea</legend>
        <div className="grupo-radio__opciones">
          {(Object.keys(ETIQUETA_RESULTADO) as Resultado[]).map((valor) => (
            <label key={valor} className="radio">
              <input
                type="radio"
                name="resultado"
                value={valor}
                checked={form.resultado === valor}
                onChange={() => cambiar('resultado', valor)}
              />
              {ETIQUETA_RESULTADO[valor]}
            </label>
          ))}
        </div>
        {errores.resultado ? (
          <p className="campo__error" role="alert">
            {errores.resultado}
          </p>
        ) : null}
      </fieldset>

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

      <Boton variante="primario" onClick={guardar}>
        Guardar observación
      </Boton>
    </section>
  )
}
