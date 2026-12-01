import { useState } from 'react'
import { Icono } from '../../components/Iconos'
import { ETIQUETA_DECISION, ETIQUETA_NIVEL, ETIQUETA_RESULTADO } from '../../lib/etiquetas'
import type { Nivel, Resultado, Sesion, TipoDecision } from '../../types/contrato'
import { calcularKpis } from '../export/hallazgos'
import {
  distribucionResultados,
  filtrarSesion,
  metricasPorTarea,
  problemasFrecuentes,
  resumenDecisiones,
  SIN_FILTRO,
} from './metricas'
import type { Filtro } from './metricas'
import { ColumnasPorTarea, DonutResultados, SatisfaccionPorTarea } from './Graficos'
import { ResumenIA } from './ResumenIA'
import './dashboard.css'

interface PropsBarra {
  etiqueta: string
  valor: number
  total: number
  clase: string
}

function Barra({ etiqueta, valor, total, clase }: PropsBarra) {
  const porcentaje = total === 0 ? 0 : Math.round((valor / total) * 100)
  return (
    <li className="barra">
      <span className="barra__etiqueta">{etiqueta}</span>
      <span className="barra__pista" aria-hidden="true">
        <span className={`barra__relleno barra__relleno--${clase}`} style={{ width: `${porcentaje}%` }} />
      </span>
      <span className="barra__valor">
        {valor} ({porcentaje} %)
      </span>
    </li>
  )
}

function textoSatisfaccion(valor: number | null): string {
  return valor === null ? 'N/D' : `${valor} / 5`
}

export function Dashboard({ sesion }: { sesion: Sesion }) {
  const [filtro, setFiltro] = useState<Filtro>(SIN_FILTRO)
  const filtrada = filtrarSesion(sesion, filtro)
  const kpis = calcularKpis(filtrada)
  const resultados = distribucionResultados(filtrada)
  const total = filtrada.observaciones.length
  const filas = metricasPorTarea(filtrada)
  const problemas = problemasFrecuentes(filtrada)
  const decisiones = resumenDecisiones(filtrada)
  const totalDecisiones = decisiones.aceptada + decisiones.editada + decisiones.descartada
  const hayFiltro = filtro.participanteId !== '' || filtro.tareaId !== ''

  return (
    <>
    <section className="tarjeta dashboard" aria-labelledby="titulo-dashboard">
      <h2 id="titulo-dashboard">Dashboard de resultados</h2>

      <div className="dashboard__filtros">
        <div className="campo">
          <label htmlFor="filtro-participante" className="campo__etiqueta">
            Filtrar por participante
          </label>
          <select
            id="filtro-participante"
            value={filtro.participanteId}
            onChange={(e) => setFiltro({ ...filtro, participanteId: e.target.value })}
          >
            <option value="">Todos</option>
            {sesion.participantes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} — {p.perfil}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="filtro-tarea" className="campo__etiqueta">
            Filtrar por tarea
          </label>
          <select
            id="filtro-tarea"
            value={filtro.tareaId}
            onChange={(e) => setFiltro({ ...filtro, tareaId: e.target.value })}
          >
            <option value="">Todas</option>
            {sesion.tareas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.id} — {t.descripcion}
              </option>
            ))}
          </select>
        </div>
        {hayFiltro ? (
          <button type="button" className="btn btn--secundario" onClick={() => setFiltro(SIN_FILTRO)}>
            Quitar filtros
          </button>
        ) : null}
      </div>

      <p className="texto-suave" role="status" aria-live="polite">
        {total} {total === 1 ? 'observación' : 'observaciones'} en el análisis
      </p>

      {total === 0 ? (
        <p className="dashboard__vacio">No hay observaciones que coincidan con el filtro.</p>
      ) : (
        <>
          <dl className="dashboard__kpis">
            <div className="kpi-tarjeta kpi-tarjeta--exito">
              <dt>
                <Icono nombre="objetivo" tamano={18} />
                Efectividad (tasa de éxito)
              </dt>
              <dd>{kpis.tasaExito} %</dd>
              <dd className="kpi-tarjeta__ayuda">Tareas completadas sin ayuda</dd>
            </div>
            <div className="kpi-tarjeta kpi-tarjeta--tiempo">
              <dt>
                <Icono nombre="reloj" tamano={18} />
                Eficiencia (tiempo promedio)
              </dt>
              <dd>{kpis.tiempoPromedio} s</dd>
              <dd className="kpi-tarjeta__ayuda">Segundos por tarea</dd>
            </div>
            <div className="kpi-tarjeta kpi-tarjeta--errores">
              <dt>
                <Icono nombre="alerta" tamano={18} />
                Errores totales
              </dt>
              <dd>{kpis.erroresTotales}</dd>
              <dd className="kpi-tarjeta__ayuda">Suma de los errores observados</dd>
            </div>
            <div className="kpi-tarjeta kpi-tarjeta--satisfaccion">
              <dt>
                <Icono nombre="sonrisa" tamano={18} />
                Satisfacción promedio
              </dt>
              <dd>{textoSatisfaccion(kpis.satisfaccionPromedio)}</dd>
              <dd className="kpi-tarjeta__ayuda">Valoración de 1 a 5</dd>
            </div>
          </dl>

          <h3>Vista gráfica</h3>
          <div className="graficos">
            <DonutResultados resultados={resultados} total={total} tasaExito={kpis.tasaExito} />
            <ColumnasPorTarea
              filas={filas}
              titulo="Tiempo promedio por tarea"
              unidad="s"
              valor={(f) => f.tiempoPromedio}
              color="linear-gradient(180deg, #6366f1, #3730a3)"
            />
            <ColumnasPorTarea
              filas={filas}
              titulo="Errores por tarea"
              unidad="err."
              valor={(f) => f.errores}
              color="linear-gradient(180deg, #f87171, #b3261e)"
            />
            <SatisfaccionPorTarea filas={filas} />
          </div>

          <div className="dashboard__rejilla">
            <div>
              <h3>Detalle de los resultados</h3>
              <ul className="barras">
                {(Object.keys(ETIQUETA_RESULTADO) as Resultado[]).map((r) => (
                  <Barra key={r} etiqueta={ETIQUETA_RESULTADO[r]} valor={resultados[r]} total={total} clase={r} />
                ))}
              </ul>
            </div>
            <div>
              <h3>Hallazgos refinados por severidad</h3>
              {kpis.hallazgosRefinados === 0 ? (
                <p className="texto-suave">Aún no hay hallazgos refinados con IA.</p>
              ) : (
                <ul className="barras">
                  {(['alta', 'media', 'baja'] as Nivel[]).map((n) => (
                    <Barra
                      key={n}
                      etiqueta={ETIQUETA_NIVEL[n]}
                      valor={kpis.porSeveridad[n]}
                      total={kpis.hallazgosRefinados}
                      clase={n}
                    />
                  ))}
                </ul>
              )}
            </div>
          </div>

          <h3>Decisiones sobre las sugerencias de la IA</h3>
          {totalDecisiones === 0 ? (
            <p className="texto-suave">Aún no hay decisiones registradas.</p>
          ) : (
            <ul className="barras">
              {(Object.keys(ETIQUETA_DECISION) as TipoDecision[]).map((t) => (
                <Barra
                  key={t}
                  etiqueta={ETIQUETA_DECISION[t]}
                  valor={decisiones[t]}
                  total={totalDecisiones}
                  clase="neutro"
                />
              ))}
            </ul>
          )}

          <h3>Problemas más frecuentes</h3>
          {problemas.length === 0 ? (
            <p className="texto-suave">No se registraron problemas detectados.</p>
          ) : (
            <ol className="dashboard__problemas">
              {problemas.map((p) => (
                <li key={p.texto}>
                  {p.texto}{' '}
                  <span className="chip chip--neutro">
                    {p.veces} {p.veces === 1 ? 'vez' : 'veces'}
                  </span>
                </li>
              ))}
            </ol>
          )}

          <h3>Desempeño por tarea</h3>
          <div className="dashboard__tabla">
            <table>
              <thead>
                <tr>
                  <th scope="col">Tarea</th>
                  <th scope="col">Obs.</th>
                  <th scope="col">Éxito</th>
                  <th scope="col">Tiempo prom.</th>
                  <th scope="col">Errores</th>
                  <th scope="col">Satisfacción</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f) => (
                  <tr key={f.tarea.id}>
                    <th scope="row">
                      {f.tarea.id} — {f.tarea.descripcion}
                    </th>
                    <td>{f.observaciones}</td>
                    <td>{f.tasaExito} %</td>
                    <td>{f.tiempoPromedio} s</td>
                    <td>{f.errores}</td>
                    <td>{textoSatisfaccion(f.satisfaccionPromedio)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
    <ResumenIA />
    </>
  )
}
