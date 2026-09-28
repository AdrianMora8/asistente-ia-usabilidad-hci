import { useState } from 'react'
import { useSesion } from '../../state/useSesion'
import { Boton } from '../../components/ui'
import { ExportPanel } from '../export/ExportPanel'
import { DetalleObservacion } from './DetalleObservacion'
import { FormularioObservacion } from './FormularioObservacion'
import { ListaObservaciones } from './ListaObservaciones'

export function Ejecucion() {
  const { estado, dispatch } = useSesion()
  const [exportAbierto, setExportAbierto] = useState(
    () => new URLSearchParams(window.location.search).get('export') === '1',
  )
  const { sesion, seleccionId } = estado
  const seleccionada = sesion.observaciones.find((o) => o.id === seleccionId)
  const refinadas = sesion.observaciones.filter((o) => o.estado === 'editada').length

  return (
    <div className="ejecucion">
      <div className="ejecucion__barra">
        <div>
          <h2 className="ejecucion__proyecto">{sesion.proyecto.nombre}</h2>
          <p className="texto-suave">
            {sesion.observaciones.length} observaciones · {refinadas} refinadas
          </p>
        </div>
        <div className="ejecucion__acciones">
          <Boton onClick={() => dispatch({ tipo: 'IR_A_FASE', fase: 'configuracion' })}>
            Volver a configuración
          </Boton>
          <Boton variante="primario" onClick={() => setExportAbierto(true)}>
            Exportar hallazgos
          </Boton>
        </div>
      </div>

      <div className="ejecucion__rejilla">
        <ListaObservaciones />
        {seleccionada ? (
          <DetalleObservacion key={seleccionada.id} observacion={seleccionada} />
        ) : (
          <FormularioObservacion />
        )}
      </div>

      {exportAbierto && <ExportPanel sesion={sesion} onCerrar={() => setExportAbierto(false)} />}
    </div>
  )
}
