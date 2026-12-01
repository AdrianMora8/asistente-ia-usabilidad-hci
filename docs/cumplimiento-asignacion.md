# Cumplimiento de la asignación

Contrasta el proyecto con la asignación *Proyecto integrador: entrega del producto final* (Usability Test Dashboard 2.0). **Cumple** significa que existe y está verificado; **Parcial** y **Pendiente** indican lo que falta y quién debe aportarlo. No se marcó como cumplido nada que no tenga evidencia.

## Requisitos del producto final

| # | Requisito de la asignación | Estado | Evidencia | Qué falta |
|---|---|---|---|---|
| 1 | Diagnóstico y evaluación del aplicativo original | Parcial | `docs/evaluacion/evaluacion-heuristica.md` (revisión de la versión actual), informe sección 3 | Capturas y evaluación de la versión inicial; evaluaciones heurísticas de cada integrante |
| 2 | Heurísticas de Nielsen, Gestalt, metáforas y DCU | Cumple | Matriz heurística en la aplicación, `docs/diseno-fidelidades.md`, `docs/guia-exposicion.md` | Perfil de usuarios validado y curva emocional del equipo |
| 3 | Rediseño UX/UI, wireframes y prototipos navegables | Parcial | `docs/wireframes-lofi.md`, `docs/img/`, la propia aplicación y el prototipo propuesto por la IA | Enlace al prototipo en Figma o Penpot, sitemap y user flow |
| 4 | Interfaz web adaptable (responsive) | Cumple | Revisión a 375 px en `docs/auditoria-accesibilidad.md` | — |
| 5 | Gestión de evaluaciones, tareas, participantes, tiempos, errores y satisfacción | Parcial | Asistente con plan (objetivo, alcance y criterio de éxito), registro y satisfacción | Solo maneja una evaluación a la vez |
| 6 | Dashboard interactivo | Cumple | Pestaña Dashboard con filtros, gráficos y resumen con IA | — |
| 7 | IA para análisis, clasificación y priorización | Cumple | Análisis por observación y resumen global (`docs/arquitectura.md`) | Probar los prompts nuevos con una clave real de Gemini |
| 8 | Borrador del Sprint Backlog asistido por IA (historias, tareas técnicas, prioridades y criterios) | Cumple | Exportación "Sprint Backlog priorizado" y detalle de cada historia | — |
| 9 | Exportación del Sprint Backlog en Markdown y PDF | Cumple | Panel "Exportar Sprint Backlog" (`sprint-backlog-*.md` y `.pdf`) | — |
| 10 | Evaluación con usuarios, SUS y comparación inicial y final | Pendiente | Protocolo, cuestionario SUS y pantalla de comparación listos | **Aplicar las pruebas** con compañeros y registrar los resultados reales |
| 11 | Implementación de las mejoras identificadas | Cumple | `docs/trazabilidad.md` (hallazgos T-01 a T-10 con sus commits) | Hallazgos abiertos H1, H5, H7 y H9 |
| 12 | SCRUM y evidencia del trabajo colaborativo en GitHub | Parcial | Documento `docs/scrum/evidencia-scrum.md`, ramas y pull requests de los sprints 2 a 4 | Issues y pull requests de los sprints 5 y 6; aportes de cada integrante |

## Entregables obligatorios

| Entregable | Estado | Dónde está | Qué falta |
|---|---|---|---|
| Enlace al repositorio con acceso para el docente | Parcial | <https://github.com/AdrianMora8/asistente-ia-usabilidad-hci> | Subir `main` y la etiqueta; dar acceso al docente si el repositorio es privado |
| Aplicativo funcional o instrucciones de ejecución | Cumple | `README.md` | — |
| Enlace al prototipo final en Figma, Penpot o equivalente | Pendiente | Capturas Lo-Fi, Mid-Fi y Hi-Fi en `docs/img/` | **El enlace lo aporta el equipo** |
| Informe técnico final en PDF con formato institucional | Parcial | Informe redactado (con marcadores **[COMPLETAR]**) | Completarlo, aplicar el formato institucional y exportarlo a PDF |
| Evidencias de las evaluaciones de usabilidad y accesibilidad | Parcial | `docs/evaluacion/`, `docs/auditoria-accesibilidad.md`, módulo Matrices | Resultados de las pruebas con usuarios |
| Product Backlog, Sprint Backlog y evidencias de SCRUM | Cumple | Documento `docs/scrum/evidencia-scrum.md` en el repositorio | Roles y retrospectiva reales del equipo |
| Evidencias de la integración y el funcionamiento de la IA | Parcial | `docs/arquitectura.md`, `docs/sprints-finales/evidencias-sprint-2.md` (respuesta real de Gemini) | Evidencia con clave real de los prompts nuevos |
| Matriz de trazabilidad hallazgos, mejoras y validación | Cumple | `docs/trazabilidad.md` | Completar la validación con usuarios |
| Participación de todos los integrantes en commits, ramas, issues y pull requests | Parcial | Historial de Git de los sprints 1 a 4 | Los commits de los sprints 5 y 6 aparecen con un solo autor; falta que cada integrante aporte con su propio usuario |

## Advertencia de la asignación sobre funcionalidades simuladas

La asignación indica que no se considera terminado lo que presente "funcionalidades simuladas sin evidencia de implementación y validación". El modo simulado de la IA es un respaldo, no la funcionalidad principal. Para la defensa:

1. Ejecuten el sistema con una **clave real de Gemini** y conserven la evidencia (la etiqueta "Gemini" en la respuesta y las exportaciones).
2. Presenten resultados **reales** de las pruebas con usuarios, no datos de demostración.
