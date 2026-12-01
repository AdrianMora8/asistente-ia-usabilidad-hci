# Guía para la exposición y la defensa

Complementa `docs/presentacion-final.md` (guion original de 4 sprints) con lo que se agregó después: dashboard, SUS, comparación, decisiones sobre la IA y la mejora de la interfaz. La guía del proyecto integrador pide que **todos los integrantes expliquen sus aportes** y demuestren un flujo completo.

## 1. Qué hicimos, en un minuto

Partimos de la plantilla Excel de pruebas de usabilidad y construimos una aplicación web que:

1. **Registra** una prueba de usabilidad (plan, participantes, tareas y una observación por tarea).
2. **Convierte cada observación** en una historia de usuario, criterios de aceptación y tareas técnicas con IA, y también resume toda la evaluación. La persona **acepta, edita o descarta** y cada decisión queda registrada.
3. **Muestra resultados** (efectividad, eficiencia, errores, satisfacción) y **exporta** los hallazgos revisados a Markdown y PDF.
4. **Mide la usabilidad** con SUS comparando la versión inicial con la final. El proyecto se desarrolló con SCRUM, que se documenta en `docs/scrum/evidencia-scrum.md` y no es una función de la aplicación.

Si la IA falla, el sistema responde con un análisis simulado y lo rotula, así que nunca se cae.

> **Si el docente pide evaluar una interfaz externa** (por ejemplo, un sistema en Heroku) con tareas y matrices, sigan `docs/evaluacion/guion-evaluacion-sistema-externo.md`: indica qué método se registra en qué pantalla (módulo **Matrices y rediseño**) y cómo presentar las mejoras y la propuesta de interfaz con IA.

## 2. Cómo aplicamos los temas del curso

| Tema del curso | Qué aplicamos | Dónde se ve en la demo |
|---|---|---|
| Usabilidad (ISO 9241-11) | Efectividad, eficiencia y satisfacción como indicadores del dashboard y del SUS | Pestaña Dashboard |
| Accesibilidad (POUR, WCAG) | Contraste mínimo 4,5:1 en texto y 3:1 en bordes, enlace para saltar al contenido, foco visible y atrapado en diálogos, flechas en pestañas, anuncios `aria-live`, estructura semántica | `docs/auditoria-accesibilidad.md` y tecla Tab |
| Metáforas y manipulación directa | La IA como asistente que propone un borrador; el wizard por pasos | Bloque "Sugerido por IA" y wizard |
| Percepción y Gestalt | Similitud y proximidad: todo lo de la IA en violeta con borde punteado y lo revisado en verde sólido; continuidad en los pasos numerados | Detalle de una observación |
| Carga cognitiva y modelos mentales | Una acción principal por pantalla, una sola barra de módulos, fases claras y guía de 4 pasos | Pantalla de inicio |
| DCU | Usuarios, tareas y contexto de uso; ciclo iterativo: evaluar, corregir y volver a evaluar (hallazgo H3 y las mejoras de esta versión) | `docs/evaluacion/evaluacion-heuristica.md` |
| Emoción y experiencia de usuario | Objetivo emocional de confianza y control: la IA nunca decide sola, siempre se ve qué es suyo y qué es tuyo | Aceptar, editar o descartar |
| Prototipado (Lo, Mid y Hi-Fi) | Wireframes, escala de grises para validar estados y sistema visual final | `docs/diseno-fidelidades.md` |
| Implementación web | HTML5 semántico, CSS responsive revisado a 375 px, formularios con validación y mensajes claros | Reducir la ventana |
| Evaluación y validación | Protocolo de pruebas, evaluación heurística de Nielsen, SUS y comparación inicial y final | Pestaña Evaluación SUS |

## 3. Qué mejoró en la interfaz y por qué

| Problema detectado | Principio de IHC | Mejora |
|---|---|---|
| Tres filas de "pastillas" casi iguales (módulos, fases y pasos) | Consistencia, carga cognitiva | Barra superior con identidad, una sola barra de pestañas para los módulos y fases con aspecto distinto |
| El indicador "1 Configuración / 2 Ejecución" parecía interactivo y no lo era (H4) | Consistencia, visibilidad del estado | Ahora navega y, si está deshabilitado, explica por qué |
| Quien llegaba por primera vez no sabía qué hacer (H10) | Ayuda y documentación, reconocimiento antes que recuerdo | Guía de bienvenida de 4 pasos y botón Ayuda con glosario |
| Siglas sin explicar como BV y SP (H2) | Coincidencia con el mundo real | Glosario en la Ayuda |
| Estados vacíos sin orientación | Visibilidad del estado, prevención de errores | Mensajes que dicen qué falta y qué hacer |
| Indicadores del dashboard poco jerárquicos | Jerarquía visual, Gestalt | Tarjetas con icono, valor grande, explicación y color de acento |
| Tablero con columnas iguales | Percepción y color con significado | Cada estado con su color y siempre con texto |

Capturas en `docs/img/evidencias/ui-v2-*.jpg`.

## 4. Guion de la demostración (7 minutos)

Antes de empezar: backend y frontend encendidos, ventana a unos 1280 px, navegador con los datos del sitio borrados para que se vea la bienvenida.

1. **Inicio (30 s).** Mostrar la pantalla de bienvenida y explicar los 4 pasos. Abrir **Ayuda** un momento: glosario y límites de la IA.
2. **Ejemplo (30 s).** Pulsar "Ver con datos de ejemplo". Señalar el aviso amarillo: son **datos de demostración**, no resultados reales.
3. **Observaciones (45 s).** Abrir P2 · T1: versión evaluada, satisfacción, editar y eliminar.
4. **IA (90 s).** "Analizar con IA": estado de carga y bloque violeta punteado con su origen. Mostrar historia, criterios y **tareas técnicas**. **Editar** una frase y guardar (pasa a verde "Editado por ti"); en otra observación, **Descartar** y mostrar el historial de decisiones.
5. **Dashboard (60 s).** Indicadores, filtro por participante, decisiones sobre la IA y **resumen global con IA** (generar, editar el texto).
6. **Exportar (45 s).** Vista Markdown (casillas para GitHub Issues) y PDF con la nota de demostración y el resumen.
7. **Metodología SCRUM (45 s).** Se explica con `docs/scrum/evidencia-scrum.md` (fuera de la aplicación): roles, Product Backlog priorizado, sprints, revisiones y retrospectivas, y por qué el equipo registró 6 sprints frente a los 4 de la guía.
8. **Evaluación (45 s).** Cuestionario SUS y comparación inicial y final. Mostrar la tabla con los datos **reales** de las pruebas.
9. **Accesibilidad (30 s).** Navegar con Tab: enlace para saltar al contenido, foco visible y diálogo que atrapa el foco.

**Plan B.** Sin internet o sin clave de Gemini el análisis sale con la etiqueta "Simulado": explicar que es el comportamiento previsto.

## 5. Reparto sugerido

Propuesta según los aportes que constan en Git; ajusten según lo que cada uno pueda explicar con seguridad.

| Parte | Quién | Qué debe poder explicar |
|---|---|---|
| Problema, objetivos y diagnóstico | Adrián | Por qué se pivotó a un asistente de refinamiento y qué limitaba la versión inicial |
| Módulo de IA y arquitectura | Cristian | Prompt restrictivo, tres capas de validación, modo simulado y por qué se eligió Gemini |
| Diseño y prototipos | Matius | Lo, Mid y Hi-Fi, y la justificación de IHC de cada decisión visual |
| Exportación, dashboard y calidad | Sebas | Indicadores, Markdown y PDF, y las pruebas automáticas |
| SCRUM, GitHub y trazabilidad | Oscar | GitFlow, pull requests, sprints, cambio de cronograma y retrospectiva |

Todos deben saber explicar el código de la rama del Sprint 5, aunque se desarrolló con asistencia de IA (ver README).

## 6. Preguntas probables y cómo responderlas con honestidad

| Pregunta | Respuesta |
|---|---|
| ¿Qué hace la IA y qué decide el investigador? | La IA propone un borrador; la persona acepta, edita o descarta y queda registrado. Nada se exporta sin esa revisión |
| ¿Cómo evitan que la IA invente cosas? | Prompt restrictivo con salida JSON, validación de cada campo en el backend y modo simulado como último recurso |
| ¿Qué pasa si la IA falla? | El sistema responde con un análisis simulado y lo rotula "Simulado" |
| ¿Por qué no usan base de datos? | Es un proyecto académico: se guarda en el navegador. Está declarado como limitación y es trabajo futuro |
| ¿Probaron con usuarios reales? | Responder solo con los datos reales: cuántos participantes, el SUS promedio y las limitaciones. **No inventar resultados** |
| ¿Qué no está terminado? | Los prompts nuevos no se probaron con una clave real, el lector de pantalla no se probó y los hallazgos H1, H2, H5, H7 y H9 siguen abiertos |
| ¿Quién escribió el código? | Cada uno explica su parte; la rama del Sprint 5 se hizo con asistencia de Claude, declarada en el README |

## 7. Lista antes de presentar

- [ ] Resultados reales de las pruebas con compañeros cargados en el sistema (SUS y observaciones con su versión)
- [ ] Informe completado: marcadores **[COMPLETAR]** resueltos, integrantes y usuarios de GitHub confirmados
- [ ] Rama integrada en la principal, con etiqueta o hash anotados en el README y el informe
- [ ] Ensayo completo con cronómetro y reparto de partes
- [ ] Backend y frontend probados en el computador de la presentación; clave de Gemini opcional
- [ ] "Empezar con datos reales" pulsado antes de registrar pruebas reales
