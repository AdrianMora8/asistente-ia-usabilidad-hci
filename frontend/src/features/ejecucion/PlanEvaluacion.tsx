import type { Sesion } from '../../types/contrato'

/** Consulta del plan de la evaluación durante la ejecución: objetivo, alcance, participantes y criterios de éxito. */
export function PlanEvaluacion({ sesion }: { sesion: Sesion }) {
  const { proyecto, participantes, tareas } = sesion
  return (
    <details className="plan">
      <summary>Plan de la evaluación</summary>
      <div className="plan__cuerpo">
        <dl>
          <dt>Objetivo</dt>
          <dd>{proyecto.objetivo?.trim() || 'Sin indicar'}</dd>
          <dt>Alcance</dt>
          <dd>{proyecto.alcance?.trim() || 'Sin indicar'}</dd>
          <dt>Participantes</dt>
          <dd>{participantes.map((p) => `${p.id} (${p.perfil || 'sin perfil'})`).join(', ') || 'Sin participantes'}</dd>
        </dl>
        <table>
          <thead>
            <tr>
              <th scope="col">Tarea</th>
              <th scope="col">Criterio de éxito</th>
            </tr>
          </thead>
          <tbody>
            {tareas.map((t) => (
              <tr key={t.id}>
                <th scope="row">
                  {t.id} — {t.descripcion}
                </th>
                <td>{t.criterioExito?.trim() || 'Sin indicar'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  )
}
