# Protocolo de pruebas de usabilidad

Documento base para la **APE 6 (Evaluación y validación)** y para el módulo de evaluación del proyecto integrador.
**Estado:** protocolo listo para aplicar. Los resultados de las secciones 7 y 8 **deben completarse con personas reales**; no hay datos de prueba cargados.

## 1. Contexto y objetivo

- **Sistema evaluado:** Asistente IA para Pruebas de Usabilidad (módulos Asistente, Dashboard, Evaluación SUS y Matrices y rediseño).
- **Objetivo:** comprobar si una persona nueva puede configurar un plan de prueba, registrar observaciones, refinar la sugerencia de la IA y exportar hallazgos sin ayuda excesiva.
- **Criterios de la ISO 9241-11 que se miden:** efectividad, eficiencia y satisfacción.

## 2. Participantes

- Entre **3 y 5 compañeros** que no hayan programado el sistema (con 5 personas se detecta la mayoría de los problemas de usabilidad más graves).
- Anota solo un código (P1, P2…) y el perfil (por ejemplo, "estudiante de 5.º nivel de Software"). No se registran datos personales.
- Antes de empezar, explica de forma verbal el propósito, que se evalúa el sistema y no a la persona, y que puede detenerse cuando quiera. Pide su aceptación.

## 3. Tareas del guion

Entrega las tareas una por una, sin explicar cómo se hacen. El sistema se abre en una sesión nueva (botón "Reiniciar sesión").

| ID | Tarea | Éxito si… | Tiempo límite |
|---|---|---|---|
| T1 | Configurar un plan de prueba: proyecto, 2 participantes y 2 tareas, y llegar a "Comenzar ejecución". | Llega a la pantalla de ejecución. | 4 min |
| T2 | Registrar una observación completa (resultado, tiempo, errores, satisfacción y comentario). | La observación aparece en la lista. | 3 min |
| T3 | Analizar la observación con la IA, editar la historia de usuario y guardarla. | La observación queda en estado "Editada". | 3 min |
| T4 | Abrir el Dashboard e indicar la tasa de éxito y el problema más frecuente de un solo participante. | Responde con los valores correctos aplicando el filtro. | 3 min |
| T5 | Exportar los hallazgos a Markdown y descargar el archivo. | El archivo `.md` se descarga. | 2 min |
| T6 | En Matrices y rediseño, registrar un problema en la matriz heurística e indicar la severidad máxima de esa heurística. | El problema aparece en la tabla y la fila de la heurística muestra el valor correcto. | 3 min |

Resultado de cada tarea: **Sí** (sin ayuda), **Con ayuda** (necesitó una pista) o **No** (no la completó o superó el tiempo límite).

## 4. Qué se mide

| Criterio ISO 9241-11 | Métrica | Cómo se obtiene |
|---|---|---|
| Efectividad | Tasa de éxito por tarea | Resultado Sí / Con ayuda / No en la hoja de registro |
| Eficiencia | Tiempo por tarea y número de errores | Cronómetro y conteo de errores del observador |
| Satisfacción | Puntaje SUS (0–100) y valoración 1–5 por tarea | Cuestionario SUS y campo de satisfacción de cada observación |

## 5. Métodos aplicados (matriz método – objetivo – métrica)

| Método | Objetivo | Métrica o producto |
|---|---|---|
| Prueba de usabilidad con tareas (pensando en voz alta) | Detectar dificultades reales de uso | Éxito, tiempo, errores y comentarios |
| Cuestionario SUS | Medir la satisfacción global | Puntaje 0–100 por participante y promedio |
| Evaluación heurística de Nielsen | Detectar problemas de diseño sin usuarios | Lista de problemas con severidad (ver `evaluacion-heuristica.md`) |
| Revisión de accesibilidad | Verificar WCAG 2.2 AA | Tabla de `docs/auditoria-accesibilidad.md` |

## 6. Procedimiento

1. Prepara el sistema (`npm start` en `backend` y `npm run dev` en `frontend`) y abre la aplicación en una ventana nueva.
2. Lee la bienvenida y pide la aceptación verbal (sección 2).
3. Pide pensar en voz alta mientras hace las tareas. Anota lo que dice sin interrumpir.
4. Para cada tarea: marca el inicio, observa, anota resultado, tiempo, errores y frases textuales.
5. **Registra cada tarea como una observación en el propio Asistente** (módulo "Asistente IA"): así el Dashboard y los reportes PDF y Markdown muestran los resultados reales de la prueba.
6. Al final, la persona responde el cuestionario SUS en el módulo **Evaluación SUS** (ver `cuestionario-sus.md`), eligiendo la versión evaluada.
7. Agradece y anota observaciones generales.

## 7. Hoja de registro (copiar una por participante)

| Participante | Perfil | Versión evaluada |
|---|---|---|
| | | ☐ Inicial ☐ Final |

| Tarea | Resultado (Sí / Con ayuda / No) | Tiempo (s) | Errores | Satisfacción (1–5) | Comentario textual |
|---|---|---|---|---|---|
| T1 | | | | | |
| T2 | | | | | |
| T3 | | | | | |
| T4 | | | | | |
| T5 | | | | | |
| T6 | | | | | |

## 8. Comparativa antes / después

El documento integrador pide demostrar si la versión mejorada es más usable. Para compararlas:

1. **Definan qué es la "versión inicial"** (decisión pendiente del equipo): por ejemplo, el aplicativo Usability Test Dashboard original o el proceso con la plantilla Excel. Guarden capturas y la lista de problemas que tenía.
2. Apliquen el mismo guion de tareas (adaptado a lo que permita esa versión) y el mismo SUS a cada versión.
3. Registren cada cuestionario en el módulo Evaluación SUS con su versión; el módulo muestra el promedio de cada una y la diferencia en puntos.
4. Reporten tasa de éxito, tiempo y errores de cada versión en una tabla y concluyan.

**Limitaciones que deben declarar:** muestra pequeña (3 a 5 personas), participantes que son compañeros del mismo curso y evaluadores que conocen el sistema. Los resultados son orientativos, no estadísticamente concluyentes.
