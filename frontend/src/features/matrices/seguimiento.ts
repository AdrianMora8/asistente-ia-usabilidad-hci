import type { Observacion } from '../../types/contrato'
import { idHallazgoDe } from './desdeObservacion'
import type { EstadoSeguimiento, HallazgoHeuristico } from './estado'

export interface FilaTrazabilidad {
  /** Código estable dentro de la tabla: H-01, H-02… por orden de severidad. */
  codigo: string
  hallazgo: HallazgoHeuristico
  seguimiento: EstadoSeguimiento
  /** Historia de usuario de la observación de la que salió el hallazgo, si la hay. */
  historia: string | null
}

/** Une cada hallazgo con la historia de usuario de su observación y con el estado de su mejora. */
export function filasTrazabilidad(hallazgos: HallazgoHeuristico[], observaciones: Observacion[]): FilaTrazabilidad[] {
  return hallazgos
    .filter((h) => h.severidad > 0)
    .sort((a, b) => b.severidad - a.severidad)
    .map((hallazgo, i) => {
      const origen = observaciones.find((o) => idHallazgoDe(o.id) === hallazgo.id)
      const analisis = origen?.analisisEditado ?? origen?.analisis
      return {
        codigo: `H-${String(i + 1).padStart(2, '0')}`,
        hallazgo,
        seguimiento: hallazgo.seguimiento ?? 'abierto',
        historia: analisis?.historiaUsuario?.trim() || null,
      }
    })
}
