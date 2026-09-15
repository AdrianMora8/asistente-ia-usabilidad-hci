# Mapeo: plantilla Excel → modelo de datos

Basado en `docs/referencias/Plantilla_Usability_Test_Dashboard.xlsx`.

## Hoja "Registro observación" → entidad `Observacion`
| Columna Excel | Campo del modelo | Tipo |
|---|---|---|
| Participante | `participanteId` | string |
| Perfil | `perfilParticipante` | string |
| Tarea | `tareaId` | string |
| Éxito | `resultado` | enum: `si` \| `con_ayuda` \| `no` |
| Tiempo (seg) | `tiempoSegundos` | number |
| Errores | `numeroErrores` | number |
| Comentarios clave | `comentario` | string (texto libre) |
| Problema detectado | `problemaDetectado` | string |
| Severidad | `severidad` | enum: `alta` \| `media` \| `baja` |
| Mejora propuesta | `mejoraPropuesta` | string (opcional, puede generarla la IA) |

## Hoja "Hallazgos y mejoras" → entidad `Hallazgo` (salida del AiModule)
| Columna Excel | Campo del modelo | Tipo | Origen |
|---|---|---|---|
| Problema | `titulo` | string | IA (a partir de `problemaDetectado`) |
| Evidencia observada | `evidencia` | string | IA (a partir de `comentario` + frecuencia) |
| Frecuencia | `frecuencia` | string (ej. "4/5") | calculado, agregando observaciones similares |
| Severidad | `severidad` | enum | heredado o ajustado por IA |
| Recomendación | `recomendacion` | string | IA — equivalente a "criterios de aceptación" |
| Prioridad | `prioridad` | enum: `alta` \| `media` \| `baja` | IA, basada en severidad + frecuencia |
| Estado | `estado` | enum: `pendiente` \| `en_progreso` \| `resuelto` | gestionado por el investigador, no por IA |

## Contrato de salida del AiModule (JSON estricto)
```json
{
  "historiaUsuario": "Como ... quiero ... para ...",
  "criteriosAceptacion": ["...", "..."],
  "severidad": "alta | media | baja",
  "prioridad": "alta | media | baja",
  "recomendacion": "..."
}
```
Este contrato es el que valida el DTO con `class-validator` en el backend (firewall ante respuestas impredecibles del modelo, según el PDF rector).
