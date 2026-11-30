# Evaluación heurística (Nielsen)

**Sistema:** Asistente IA para Pruebas de Usabilidad · **Fecha:** 25/11/2026

> **Qué es este documento.** La primera tabla es una **revisión preliminar** hecha por el asistente de código (Claude) leyendo el código y usando la interfaz. **No sustituye la evaluación del equipo.** Cada integrante debe recorrer el sistema por su cuenta, confirmar o corregir estos hallazgos y agregar los suyos en la sección 3. Una evaluación heurística suele combinar 3 a 5 evaluadores independientes.

## 1. Escala de severidad (Nielsen)

| Valor | Significado |
|---|---|
| 0 | No es un problema de usabilidad |
| 1 | Cosmético: solo se corrige si sobra tiempo |
| 2 | Menor: baja prioridad |
| 3 | Mayor: importante y de alta prioridad |
| 4 | Catastrófico: debe corregirse antes de usar el sistema |

## 2. Revisión preliminar

Evaluador: **Claude (revisión preliminar asistida)**. Los puntos marcados ✔ son fortalezas que se pudieron comprobar; los marcados ✖ son problemas.

| # | Heurística | Observación | Severidad |
|---|---|---|---|
| H1 | Visibilidad del estado del sistema | ✔ Estado de carga anunciado ("Generando sugerencia…"), chips de estado por observación, conteo de observaciones y avance del sprint. ✖ El análisis con IA solo muestra un indicador giratorio, sin forma de cancelar. Si Gemini no responde, el backend prueba hasta 3 modelos de 25 s cada uno, es decir, **hasta unos 75 s de espera**. | 2 |
| H2 | Coincidencia con el mundo real | ✔ Textos en español y vocabulario del dominio (observación, tarea, severidad). ✖ En el backlog aparecen términos y siglas sin explicar ("BV", "SP", "Cociente de decisión") para quien no conoce SCRUM. **Mitigado el 30/11/2026:** el glosario de la Ayuda define BV, SP y cociente de decisión; falta explicarlos en la propia tabla. | 1 |
| H3 | Control y libertad del usuario | ✔ La IA solo sugiere; la persona edita o acepta, y puede volver a editar después de aceptar. ✖ **Una observación ya guardada no se puede editar ni eliminar**: un error de digitación solo se arregla con "Reiniciar sesión", que borra todo. **Corregido el 25/11/2026:** el detalle de cada observación ahora tiene "Editar observación" y "Eliminar observación" (con confirmación; si ya había análisis, se avisa que se descartará). | 3 → 0 |
| H4 | Consistencia y estándares | ✔ Botones, chips y campos comparten estilo. ✖ El indicador "1 Configuración / 2 Ejecución" del encabezado parece un conjunto de pestañas pero no es interactivo, mientras que las demás pestañas sí lo son. Hay además dos estilos de pestañas (módulos y exportación). **Corregido el 30/11/2026:** el indicador pasó a ser navegación real (Configuración siempre; Ejecución solo con el plan completo, explicando por qué está deshabilitada) y los módulos usan una sola barra de pestañas con `aria-current`. | 2 → 0 |
| H5 | Prevención de errores | ✔ Validación con rangos, mensajes junto al campo, confirmación antes de reiniciar o eliminar. ✖ Todo se guarda solo en el navegador: borrar los datos del sitio pierde la sesión, el SCRUM y el SUS, y no hay copia de respaldo ni exportación de la sesión. | 2 |
| H6 | Reconocimiento antes que recuerdo | ✔ Las listas muestran código y descripción ("P1 — Estudiante 3er nivel"), y la escala de satisfacción y la del SUS explican sus extremos. | 0 |
| H7 | Flexibilidad y eficiencia de uso | ✖ No hay atajos de teclado ni acciones por lote (por ejemplo, analizar todas las observaciones pendientes). ✔ "Cargar ejemplo" acelera las demostraciones. | 1 |
| H8 | Diseño estético y minimalista | ✔ Interfaz limpia, jerarquía clara y color usado con moderación (violeta solo para la IA). | 0 |
| H9 | Ayudar a reconocer y recuperar errores | ✔ Mensajes específicos, botón "Reintentar" y respuesta simulada si la IA falla. ✖ Cuando se usa la respuesta simulada solo aparece la etiqueta "Simulado"; no se explica por qué ni que el análisis es menos fiable. | 1 |
| H10 | Ayuda y documentación | ✖ **No hay ayuda, tutorial ni textos de apoyo** dentro de la aplicación. El documento integrador pide que una persona nueva pueda navegar sin confusión. **Corregido el 30/11/2026:** guía de bienvenida de 4 pasos para quien llega con la sesión vacía (se puede ocultar y recuerda la decisión) y botón "Ayuda" siempre visible, con guía de uso, límites de la IA, glosario y dónde se guardan los datos. | 2 → 0 |

**Resumen de la revisión inicial:** 1 problema mayor (H3, ya corregido), 4 menores (H1, H4, H5, H10; H4 y H10 ya corregidos), 3 cosméticos (H2, H7, H9) y 2 heurísticas sin problemas (H6, H8).

### Mejoras propuestas (por prioridad)

1. ~~**H3:** permitir editar y eliminar observaciones guardadas.~~ **Hecho** (commit `feat: permitir editar y eliminar observaciones guardadas`). Pendiente de verificar con personas usuarias.
2. **H1 y H9:** mostrar el progreso y un botón de cancelar en el análisis, y explicar el aviso "Simulado".
3. ~~**H10:** agregar una ayuda breve o una pantalla de bienvenida.~~ **Hecho** (30/11/2026).
4. ~~**H4:** convertir el indicador de fases en navegación real o darle aspecto de no interactivo.~~ **Hecho** (30/11/2026).
5. **H5:** ofrecer exportar e importar la sesión como respaldo.

## 3. Evaluaciones del equipo

Cada evaluador copia esta tabla y la completa. Después se consolidan los hallazgos repetidos y se promedia la severidad.

| Evaluador | # Heurística | Problema o fortaleza encontrada | Dónde (pantalla) | Severidad (0–4) |
|---|---|---|---|---|
| | | | | |
| | | | | |
| | | | | |

## 4. Consolidado

| Problema consolidado | Heurística | Evaluadores que lo reportaron | Severidad promedio | Acción |
|---|---|---|---|---|
| | | | | |
