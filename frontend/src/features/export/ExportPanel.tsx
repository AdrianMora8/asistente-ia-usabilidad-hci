import type { Sesion } from '../../types/contrato'

interface Props {
  sesion: Sesion
  onCerrar: () => void
}

export function ExportPanel({ sesion, onCerrar }: Props) {
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-export">
      <div className="modal__caja">
        <h2 id="titulo-export">Exportar hallazgos</h2>
        <p>La exportación estará disponible pronto ({sesion.observaciones.length} observaciones).</p>
        <button type="button" className="btn btn--secundario" onClick={onCerrar}>
          Cerrar
        </button>
      </div>
    </div>
  )
}
