# Evidencia de SCRUM: Product Backlog y Sprint Backlog

SCRUM es la metodología con la que el equipo desarrolló el proyecto. Se documenta aquí, en el repositorio, y no forma parte de las funciones de la aplicación. Las fechas de los sprints cerrados salen de los commits de Git; las de los sprints en curso o por venir son planificadas.

Actualizado: 30/11/2026

## Product Backlog (priorizado por cociente de decisión = Business Value / Story Points)

| Código | Historia de usuario | BV | SP | Cociente | Sprint |
|---|---|---|---|---|---|
| HU05 | Ver un estado de "cargando" mientras la IA procesa la observación | 5 | 1 | 5.00 | Sprint 2 |
| HU11 | Registrar la satisfacción del participante en cada observación | 8 | 2 | 4.00 | Sprint 5 |
| HU03 | Mostrar las sugerencias de la IA diferenciadas del contenido humano | 7 | 2 | 3.50 | Sprint 3 |
| HU01 | Registrar una observación de prueba en un formulario digital | 9 | 3 | 3.00 | Sprint 2 |
| HU04 | Editar libremente cualquier campo generado por la IA antes de guardarlo | 9 | 3 | 3.00 | Sprint 3 |
| HU10 | Ver el listado de observaciones registradas en la sesión | 6 | 2 | 3.00 | Sprint 2 |
| HU06 | Seguir funcionando con una respuesta simulada si la API de IA falla | 8 | 3 | 2.67 | Sprint 3 |
| HU07 | Exportar los hallazgos refinados a Markdown | 8 | 3 | 2.67 | Sprint 4 |
| HU12 | Visualizar un dashboard de resultados con filtros | 8 | 3 | 2.67 | Sprint 5 |
| HU08 | Exportar un reporte en PDF con formato profesional y KPIs | 7 | 3 | 2.33 | Sprint 4 |
| HU02 | Enviar una observación al asistente IA y recibir una historia de usuario sugerida | 10 | 5 | 2.00 | Sprint 3 |
| HU16 | Revisar accesibilidad y diseño adaptativo del frontend | 6 | 3 | 2.00 | Sprint 5 |
| HU15 | Documentar el proyecto en el informe final y prepararlo para la presentación | 9 | 5 | 1.80 | Sprint 6 |
| HU14 | Evaluar la usabilidad con heurísticas de Nielsen y el cuestionario SUS | 8 | 5 | 1.60 | Sprint 6 |
| HU09 | Configurar el plan de prueba (proyecto, participantes, guion) en un wizard | 6 | 5 | 1.20 | Sprint 2 |

## Sprints

| Sprint | Fechas | Origen de las fechas | Estado | Avance | Objetivo |
|---|---|---|---|---|---|
| Sprint 1 | 14/09/2026 | Commits de Git | Cerrado | 5 de 5 (100 %) | Repositorio y flujo de trabajo listos, backlog priorizado y wireframes Lo-Fi. |
| Sprint 2 | 27/09/2026 | Commits de Git | Cerrado | 5 de 5 (100 %) | Backend NestJS con el endpoint de IA, el prompt restrictivo y la síntesis simulada. |
| Sprint 3 | 27/09/2026 | Commits de Git | Cerrado | 6 de 6 (100 %) | Frontend React: wizard, observaciones, sugerencia de IA editable y prototipos Mid/Hi-Fi. |
| Sprint 4 | 27/09/2026 al 28/09/2026 | Commits de Git | Cerrado | 6 de 6 (100 %) | Exportación a Markdown y PDF, pruebas de integración y verificación final. |
| Sprint 5 | 25/11/2026 al 29/11/2026 | Planificadas | En curso | 9 de 11 (82 %) | Cerrar los módulos del integrador: satisfacción, dashboard y accesibilidad. |
| Sprint 6 | 30/11/2026 al 02/12/2026 | Planificadas | Planificado | 0 de 4 (0 %) | Evaluación con usuarios (heurística y SUS), informe final y presentación. |

## Sprint Backlog: Sprint 1 (14/09/2026)

**Objetivo:** Repositorio y flujo de trabajo listos, backlog priorizado y wireframes Lo-Fi.

| Tarea | Historia | Responsable | Estado |
|---|---|---|---|
| Definir convenciones de commits, ramas y PRs | HU09 | Adrián | Terminado |
| Redactar el backlog del Sprint 1 | HU09 | Adrián | Terminado |
| Mapear la plantilla de observación al modelo de datos | HU01 | Adrián | Terminado |
| Dibujar los wireframes Lo-Fi del módulo de observaciones | HU10 | Adrián | Terminado |
| Priorizar el backlog de producto con Business Value y Story Points | HU02 | Adrián | Terminado |

**Revisión del sprint:** _Sin notas registradas._

## Sprint Backlog: Sprint 2 (27/09/2026)

**Objetivo:** Backend NestJS con el endpoint de IA, el prompt restrictivo y la síntesis simulada.

| Tarea | Historia | Responsable | Estado |
|---|---|---|---|
| Crear el proyecto NestJS y los tipos y DTO de la observación | HU02 | Cristian | Terminado |
| Escribir el prompt del sistema y el servicio de Gemini | HU02 | Cristian | Terminado |
| Implementar la síntesis simulada por palabras clave | HU06 | Cristian | Terminado |
| Crear el servicio de análisis, el controlador y el módulo de IA | HU02 | Cristian | Terminado |
| Pruebas unitarias y e2e del endpoint de análisis | HU02 | Cristian | Terminado |

**Revisión del sprint:** _Sin notas registradas._

## Sprint Backlog: Sprint 3 (27/09/2026)

**Objetivo:** Frontend React: wizard, observaciones, sugerencia de IA editable y prototipos Mid/Hi-Fi.

| Tarea | Historia | Responsable | Estado |
|---|---|---|---|
| Crear el proyecto React y el wizard de configuración | HU09 | Matius | Terminado |
| Formulario y lista de observaciones | HU01 | Matius | Terminado |
| Detalle de la observación y edición del análisis de IA | HU04 | Matius | Terminado |
| Estilos base y diferenciación visual IA / humano | HU03 | Matius | Terminado |
| Estado de carga y manejo de errores del análisis | HU05 | Matius | Terminado |
| Prototipos Mid-Fi y Hi-Fi del flujo | HU10 | Matius | Terminado |

**Revisión del sprint:** _Sin notas registradas._

## Sprint Backlog: Sprint 4 (27/09/2026 al 28/09/2026)

**Objetivo:** Exportación a Markdown y PDF, pruebas de integración y verificación final.

| Tarea | Historia | Responsable | Estado |
|---|---|---|---|
| Generador de Markdown de los hallazgos | HU07 | Sebas | Terminado |
| Reporte PDF con KPIs y utilidades de descarga | HU08 | Sebas | Terminado |
| Panel de exportación y pruebas | HU07 | Sebas | Terminado |
| Plan y resultados de las pruebas de integración | HU08 | Sebas | Terminado |
| Modelos de respaldo de Gemini y corrección del scroll en móvil | HU02 | Adrián | Terminado |
| Integrar los PR de los sprints 2, 3 y 4 en develop | HU08 | Oscar | Terminado |

**Revisión del sprint:** _Sin notas registradas._

**Retrospectiva (borrador por confirmar por el equipo):**

Salió bien:
- Cada funcionalidad se integró con un pull request numerado hacia develop.
- Quedaron pruebas automatizadas del backend y del frontend en verde.

Salió mal:
- El desarrollo se concentró en pocos días: 36 de 46 commits son del 27/09 y no se repartió por semanas.

Acuerdos:
- Planificar los sprints con fechas por semana y registrar el avance al menos cada 2 o 3 días.

## Sprint Backlog: Sprint 5 (25/11/2026 al 29/11/2026)

**Objetivo:** Cerrar los módulos del integrador: satisfacción, dashboard y accesibilidad.

| Tarea | Historia | Responsable | Estado |
|---|---|---|---|
| Campo de satisfacción: formulario, backend, KPI y exportaciones | HU11 | — | Terminado |
| Pestaña Dashboard con filtros, barras y desempeño por tarea | HU12 | — | Terminado |
| Revisar accesibilidad (contraste, teclado, aria-live) y responsive | HU16 | — | Terminado |
| Editar y eliminar observaciones guardadas (hallazgo H3) | HU01 | — | Terminado |
| Tareas técnicas, descarte de sugerencias y registro de decisiones | HU02 | — | Terminado |
| Resumen global de la evaluación con IA | HU02 | — | Terminado |
| Módulo de evaluación SUS y comparación inicial / final | HU14 | — | Terminado |
| Datos de demostración, README y documento de arquitectura | HU15 | — | Terminado |
| Documentar SCRUM en `docs/scrum` y retirarlo de la aplicación | HU15 | — | Terminado |
| Probar la IA con una clave real de Gemini | HU02 | — | Pendiente |
| Confirmar integrantes y usuarios de GitHub en el README | HU15 | — | Pendiente |

**Revisión del sprint:** _Sin notas registradas._

## Sprint Backlog: Sprint 6 (30/11/2026 al 02/12/2026)

**Objetivo:** Evaluación con usuarios (heurística y SUS), informe final y presentación.

| Tarea | Historia | Responsable | Estado |
|---|---|---|---|
| Aplicar el cuestionario SUS a 3–5 participantes | HU14 | — | Pendiente |
| Realizar la evaluación heurística de Nielsen | HU14 | — | Pendiente |
| Redactar el informe final (11 secciones del integrador) | HU15 | — | Pendiente |
| Ensayar la demostración y preparar la presentación | HU15 | — | Pendiente |

**Revisión del sprint:** _Sin notas registradas._

## Cronograma: plan de la guía frente a lo registrado

| Sprint de la guía | Semanas | Fechas | Enfoque |
|---|---|---|---|
| Sprint 1 | 10–11 | 12/10 al 23/10/2026 | Diagnóstico, requisitos, backlog y diseño inicial |
| Sprint 2 | 12–13 | 26/10 al 06/11/2026 | Prototipado, rediseño e inicio de implementación |
| Sprint 3 | 14–15 | 09/11 al 20/11/2026 | Implementación funcional, integración de IA y pruebas |
| Sprint 4 | 16 | 23/11 al 27/11/2026 | Evaluación, correcciones, validación y presentación |

El plan de la guía tiene 4 sprints; el equipo registró 6.

**Explicación del equipo:** _Sin explicación registrada._
