# Informe de hallazgos de usabilidad — Dashboard Estudiantil UTA

- **Product Owner:** Adrián Mora
- **Scrum Master:** Equipo HCI
- **Fecha de inicio:** 26/09/2026
- **Generado:** 28/09/2026 19:06

## Resumen

| Indicador | Valor |
|---|---|
| Observaciones registradas | 3 |
| Hallazgos refinados | 3 |
| Tasa de éxito | 33 % |
| Tiempo promedio | 36 s |
| Errores totales | 6 |
| Severidad alta / media / baja | 2 / 1 / 0 |

## Hallazgos

### H1 · P1-T1 · Severidad alta

- **Participante:** P1 (Estudiante 3er nivel)
- **Tarea:** T1 — Encontrar el promedio de notas del semestre
- **Resultado:** Sí · 12 s · 1 error
- **Comentario del evaluador:** "Dudó entre "Notas" y "Rendimiento" antes de entrar."
- **Problema detectado:** El nombre del menú no es claro
- **Prioridad:** Alta
- **Análisis:** Gemini · Editado por el investigador

**Historia de usuario**

> Como estudiante, quiero un menú llamado "Notas", para encontrar mis calificaciones al primer intento.

**Criterios de aceptación**

- [ ] El menú se llama "Notas"
- [ ] El 90 % de los usuarios lo encuentra al primer intento

**Recomendación**

Renombrar el menú "Rendimiento" a "Notas".

---

### H2 · P2-T1 · Severidad alta

- **Participante:** P2 (Estudiante 5to nivel)
- **Tarea:** T1 — Encontrar el promedio de notas del semestre
- **Resultado:** No · 60 s · 3 errores
- **Comentario del evaluador:** "No vio el botón para descargar el reporte."
- **Prioridad:** Alta
- **Análisis:** Simulado · Aceptado por el investigador

**Historia de usuario**

> Como usuario, quiero encontrar el botón de descarga del reporte fácilmente, para obtener mi información sin ayuda.

**Criterios de aceptación**

- [ ] El botón de descarga es visible sin hacer scroll
- [ ] El botón usa un contraste de color suficiente frente al fondo

**Recomendación**

Aumentar la jerarquía visual del botón de descarga y ubicarlo en una zona predecible.

---

### H3 · P1-T2 · Severidad media

- **Participante:** P1 (Estudiante 3er nivel)
- **Tarea:** T2 — Consultar el porcentaje de asistencia
- **Resultado:** Con ayuda · 35 s · 2 errores
- **Comentario del evaluador:** "No encontró la asistencia a primera vista."
- **Problema detectado:** Jerarquía visual débil
- **Prioridad:** Media
- **Análisis:** Gemini · Aceptado por el investigador

**Historia de usuario**

> Como estudiante, quiero ver mi porcentaje de asistencia en un lugar destacado, para consultarlo sin buscar.

**Criterios de aceptación**

- [ ] La tarjeta de asistencia es visible sin hacer scroll
- [ ] La tarjeta usa un color de alerta cuando la asistencia es menor al 80 %

**Recomendación**

Subir la tarjeta de asistencia y aumentar su jerarquía visual.
