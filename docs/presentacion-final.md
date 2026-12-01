# Guion de la presentación final

Duración objetivo: 10 minutos (7 de exposición + demo de 3). Reparto sugerido entre los 4 integrantes: cada quien presenta 2 o 3 diapositivas y uno de ellos maneja la demo.

## Diapositivas

| # | Título | Qué se dice (en una frase) | Imagen o evidencia |
|---|---|---|---|
| 1 | Asistente IA para Pruebas de Usabilidad | Presentamos el proyecto final de Interacción Humano-Computador: un asistente que convierte observaciones de pruebas en historias de usuario. | Portada con integrantes y docente |
| 2 | El problema | Tras una prueba de usabilidad, el investigador traduce a mano cada observación en historias y criterios; es lento, subjetivo y se pierden hallazgos. | Plantilla Excel original (`docs/referencias/`) |
| 3 | La solución | La IA propone un borrador (historia, criterios, severidad y prioridad) y el investigador siempre decide: la puede editar antes de exportar. | `docs/img/evidencias/flujo-2-sugerencia.png` |
| 4 | Diseño centrado en el usuario | Prototipamos en tres fidelidades: Lo-Fi, Mid-Fi y Hi-Fi; lo generado por IA se distingue visualmente de lo revisado por el investigador. | `docs/img/wireframe-*.png`, `midfi-*.png`, `hifi-*.png` |
| 5 | Arquitectura | React en el navegador, NestJS con un módulo de IA aislado, Gemini como modelo; si la IA falla el sistema responde en modo simulado y nunca se cae. | Diagrama: React → NestJS (AiModule) → Gemini / modo simulado |
| 6 | Metodología Scrum y trazabilidad | 4 sprints, tablero Kanban en GitHub, ramas por tarea, commits con convención y `Closes #ID`: cada línea de código tiene una Issue que la justifica. | Captura del tablero de GitHub Projects |
| 7 | Demo en vivo | Mostramos el flujo completo, de la configuración a la exportación. | Ver "Guion de la demo" |
| 8 | Calidad y resultados | Pruebas automáticas en backend y frontend, verificación del contrato entre ambos y pruebas manuales de punta a punta. | `docs/pruebas-integracion.md` y los resultados de `npm test` |
| 9 | Trabajo futuro y cierre | Edición en tiempo real, encadenar agentes de IA y sincronizar con Jira o Azure DevOps. | — |

## Guion de la demo (3 minutos)

Antes de empezar: backend y frontend encendidos, `GEMINI_API_KEY` en `backend/.env`, navegador en http://localhost:5173 con la pestaña de exportación cerrada.

1. Pulsa **"Cargar ejemplo"**: se abre el módulo con 3 observaciones (10 s).
2. Selecciona **P1 · T2** y pulsa **"Analizar con IA"**: se ve "Generando sugerencia…" y aparece el bloque violeta punteado **"Sugerido por IA"** (30 s). Señala la etiqueta "Gemini" y la severidad.
3. Pulsa **"Editar"**, cambia una palabra de la historia, **"Guardar cambios"**: el bloque pasa a verde sólido **"Editado por ti"** (30 s). Explica que el investigador conserva el control.
4. Selecciona **P2 · T1**, **"Analizar con IA"** y **"Aceptar"** (20 s).
5. Pulsa **"Exportar Sprint Backlog"**: muestra la **Vista PDF** con los indicadores (30 s) y la **Vista Markdown** con las casillas de criterios listas para un Issue de GitHub (30 s).
6. Pulsa **"Descargar PDF"** y ábrelo (20 s).

**Plan B:** si no hay internet o Gemini no responde, el análisis sale con la etiqueta "Simulado": el sistema sigue funcionando. Si el backend está apagado, "Cargar ejemplo" y `?demo=refinadas&export=1` permiten mostrar la exportación igualmente.

## Preguntas probables

| Pregunta | Respuesta corta |
|---|---|
| ¿La IA reemplaza al investigador? | No. Es un complemento: propone y el investigador edita o acepta. |
| ¿Qué pasa si la IA falla? | El backend responde con un análisis simulado por palabras clave; el usuario no pierde su trabajo. |
| ¿Cómo evitan respuestas raras del modelo? | Prompt restrictivo con salida JSON estricta y validación con `class-validator`; los campos inválidos se reemplazan. |
| ¿Cómo se organizaron? | Scrum con 4 sprints, GitFlow y tablero Kanban en GitHub; cada integrante tomó un sprint y trabajó con Issues, ramas y Pull Requests. |
| ¿Cómo comprobaron que funciona? | Pruebas automáticas en backend y frontend, un script que verifica el contrato entre ambos y una lista de pruebas manuales de punta a punta. |
| ¿Dónde se guardan los datos? | En el navegador (localStorage) durante la sesión; no hay base de datos porque no era parte del alcance. |