# Backlog de Producto — Asistente IA para Pruebas de Usabilidad

Historias de usuario del producto, derivadas de la plantilla Excel (`docs/referencias/Plantilla_Usability_Test_Dashboard.xlsx`, hojas "Registro observación" y "Hallazgos y mejoras") y del alcance definido en el PDF rector. Priorizadas por **Cociente de Decisión = Business Value / Story Points** (mismo criterio que la matriz de planificación original).

| # | Historia de Usuario | Business Value | Story Points | Cociente | Sprint |
|---|---|---|---|---|---|
| HU01 | Como investigador, quiero registrar una observación de prueba (participante, tarea, éxito, tiempo, errores, comentario) en un formulario digital, para no depender de la matriz Excel. | 9 | 3 | 3.00 | 2 |
| HU02 | Como investigador, quiero enviar una observación al asistente IA y recibir una historia de usuario sugerida con criterios de aceptación y severidad, para no redactarla manualmente. | 10 | 5 | 2.00 | 3 |
| HU03 | Como investigador, quiero que las sugerencias de la IA se muestren visualmente diferenciadas del contenido que yo escribo, para saber siempre qué es mío y qué es generado. | 7 | 2 | 3.50 | 3 |
| HU04 | Como investigador, quiero editar libremente cualquier campo generado por la IA antes de guardarlo, para conservar el control sobre el resultado final. | 9 | 3 | 3.00 | 3 |
| HU05 | Como investigador, quiero ver un estado de "cargando" mientras la IA procesa mi observación, para saber que el sistema está trabajando y no que se colgó. | 5 | 1 | 5.00 | 2 |
| HU06 | Como investigador, quiero que el sistema siga funcionando (con una respuesta simulada) si la API de IA falla o no hay conexión, para no perder mi trabajo. | 8 | 3 | 2.67 | 3 |
| HU07 | Como investigador, quiero exportar mis hallazgos ya refinados a Markdown, para pegarlos directo en un GitHub Issue. | 8 | 3 | 2.67 | 4 |
| HU08 | Como investigador, quiero exportar un reporte en PDF con formato profesional y KPIs, para presentarlo a stakeholders no técnicos. | 7 | 3 | 2.33 | 4 |
| HU09 | Como Product Owner, quiero configurar los datos generales del plan de prueba (proyecto, participantes, guion de tareas) en un wizard, para reemplazar la hoja "Plan de prueba" del Excel. | 6 | 5 | 1.20 | 2 |
| HU10 | Como investigador, quiero ver un listado de todas mis observaciones registradas en la sesión actual, para revisar o retomar mi trabajo. | 6 | 2 | 3.00 | 2 |

## Orden de prioridad (mayor a menor cociente)
1. HU05 (5.00) — estado de carga
2. HU03 (3.50) — diferenciación visual IA/humano
3. HU01, HU04, HU10 (3.00) — registro de observación, edición, listado
4. HU06 (2.67) — fallback sin IA
5. HU07 (2.67) — export Markdown
6. HU08 (2.33) — export PDF
7. HU02 (2.00) — sugerencia IA completa
8. HU09 (1.20) — wizard de configuración

Nota: aunque HU02 (el endpoint de IA) tiene cociente medio, es la historia **crítica** del proyecto (es el objetivo central del PDF) — se prioriza por dependencia funcional, no solo por cociente: sin HU01 (registrar observación) no existe insumo para HU02, y HU03/HU04 dependen de que HU02 ya devuelva datos.
