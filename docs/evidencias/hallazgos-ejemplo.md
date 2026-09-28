# Informe de hallazgos de usabilidad — Dashboard Estudiantil UTA

- **Product Owner:** Adrián Mora
- **Scrum Master:** Equipo HCI
- **Fecha de inicio:** 26/09/2026
- **Generado:** 30/09/2026 09:05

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

- **Participante:** P2 (Profesor tutor)
- **Tarea:** T1 — Encontrar el promedio de notas del semestre
- **Resultado:** Con ayuda · 45 s · 3 errores
- **Comentario del evaluador:** "Buscó en 'Rendimiento', no encontró, probó 'Notas' y ahí estaba."
- **Problema detectado:** La navegación no es intuitiva para el rol profesor
- **Prioridad:** Alta
- **Análisis:** Simulado · Aceptado por el investigador

**Historia de usuario**

> Como profesor, quiero acceder al promedio de notas de mis estudiantes desde el menú principal, para revisar su rendimiento sin buscar en submenús.

**Criterios de aceptación**

- [ ] El promedio de notas es accesible desde el menú principal
- [ ] El 95 % de los profesores lo encuentra en menos de 10 segundos

**Recomendación**

Agregar un acceso directo a "Promedio de notas" en el menú lateral principal.

---

### H3 · P1-T2 · Severidad media

- **Participante:** P1 (Estudiante 3er nivel)
- **Tarea:** T2 — Consultar el porcentaje de asistencia
- **Resultado:** No · 51 s · 2 errores
- **Comentario del evaluador:** "No encontró la asistencia a primera vista"
- **Problema detectado:** Jerarquía visual débil
- **Prioridad:** Media
- **Análisis:** Simulado · Aceptado por el investigador

**Historia de usuario**

> Como estudiante, quiero ver mi porcentaje de asistencia en la pantalla principal, para saber si estoy en riesgo sin navegar.

**Criterios de aceptación**

- [ ] El porcentaje de asistencia es visible en el dashboard sin scroll
- [ ] Se muestra en rojo si es menor al 80 %

**Recomendación**

Subir el widget de asistencia al área superior del dashboard y usar color de alerta cuando sea bajo.