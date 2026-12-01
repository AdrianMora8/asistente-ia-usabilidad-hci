# Guion: evaluar una interfaz externa con la aplicación

Para la presentación en la que el docente entrega un sistema externo (por ejemplo, el de *autosolución mecánica*) y pide evaluarlo "con tareas, tal cual el examen", indicar mejoras con matrices y proponer una interfaz mejorada.

> **Qué hace y qué no hace la aplicación.** No abre ni analiza el sistema externo por sí sola. El equipo lo recorre en su navegador y registra lo que encuentra; la aplicación organiza esos datos en matrices, genera las mejoras y pide a la IA una propuesta de pantalla. La propuesta es un **prototipo estático**: no cambia el sistema evaluado.

> **Credenciales.** Usen solo la cuenta que el docente asignó a su grupo. **No escriban contraseñas ni datos personales en la aplicación**: lo que se registra se guarda en el navegador y se envía a la IA.

## Qué método se hace dónde

| Método visto en clase | Dónde se registra | Resultado |
|---|---|---|
| Prueba de usabilidad con tareas (éxito, tiempo, errores) | Módulo **Asistente IA**: una observación por tarea y participante | Dashboard con efectividad, eficiencia y errores |
| Pensar en voz alta (think-aloud) | Campo "Comentario" de cada observación, con las frases textuales | Hallazgos con historia de usuario y tareas técnicas |
| Cuestionario SUS | Módulo **Evaluación SUS** | Puntaje de 0 a 100 |
| Evaluación heurística de Nielsen | **Matrices y rediseño → Matriz heurística** | Matriz de 10 heurísticas con severidad y mejora |
| Recorrido cognitivo | **Matrices y rediseño → Recorrido cognitivo** | Pasos con las cuatro preguntas del método |
| Inspección por estándares y accesibilidad | **Matrices y rediseño → Accesibilidad y estándares** | 17 criterios WCAG 2.2 con estado y mejora |
| Propuesta de mejora | **Matrices y rediseño → Propuesta de interfaz** | Cambios justificados y prototipo de pantalla |

## Paso a paso

1. **Preparación (antes de empezar).** En Asistente IA pulsen "Empezar con datos reales" si hay datos de ejemplo. En Matrices y rediseño escriban el nombre del sistema y su dirección.
2. **Definan las tareas** que pida el docente en el paso 3 de la configuración (por ejemplo, iniciar sesión o buscar un servicio). Asignen un participante por integrante (P1 a P5).
3. **Ejecuten las tareas** en el sistema externo. Quien observa cronometra, cuenta errores y anota lo que dice el participante. Registren cada tarea como observación y pulsen "Analizar con IA".
4. **Evaluación heurística.** Recorran el sistema y registren cada problema bajo la heurística que viola, con pantalla, severidad de 0 a 4, evidencia y mejora. Repártanse las heurísticas: dos por integrante.
5. **Recorrido cognitivo.** Elijan una tarea clave, dividanla en pasos y respondan las cuatro preguntas para cada uno.
6. **Accesibilidad.** Revisen los 17 criterios. Prueben el teclado (Tab), el foco visible, el contraste y las etiquetas de los campos.
7. **SUS.** Cada participante responde el cuestionario al terminar.
8. **Propuesta.** En "Propuesta de interfaz" pulsen "Generar propuesta con IA", revisen los cambios, abran el prototipo en vista de escritorio y móvil y descárguenlo.
9. **Informe.** "Descargar informe (.md)" entrega las tres matrices y la propuesta; el Dashboard y el resumen global dan los indicadores de las tareas.

## Cómo presentarlo

1. El sistema evaluado y las tareas (30 s).
2. Un resultado por método: indicadores del dashboard, matriz heurística con los problemas más graves y criterios de accesibilidad incumplidos (2 min).
3. Las mejoras: tabla de "Cambios propuestos", cada una ligada al problema y al principio que la justifica (1 min).
4. El prototipo propuesto, en escritorio y móvil (1 min). Decir con claridad que es una pantalla de referencia generada con IA y revisada por el equipo, no el sistema rediseñado.

## Frases que conviene evitar

- "La aplicación analizó el sistema": lo analizó el equipo y la aplicación organizó los resultados.
- "La IA construyó el sistema": generó un prototipo de una pantalla.
- Cualquier cifra que no salga de las pruebas reales del equipo.
