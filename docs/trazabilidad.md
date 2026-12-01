# Matriz de trazabilidad

Relaciona cada **hallazgo o requisito** con la **mejora implementada**, los **commits** que la contienen y su **validación**. Responde al entregable "matriz de trazabilidad entre los hallazgos, las mejoras implementadas y su validación" de la asignación.

**Cómo leerla.** La columna *Validación automática* indica las pruebas del repositorio que verifican la mejora. La columna *Validación con usuarios* queda **pendiente** mientras el equipo no aplique las pruebas del protocolo (`docs/evaluacion/protocolo-pruebas.md`) y registre sus resultados en la pestaña "Comparación inicial / final": no se marcó como validado nada que no lo esté.

Los hashes pertenecen a la rama principal. Los hallazgos H# son los de `docs/evaluacion/evaluacion-heuristica.md` y las auditorías de `docs/auditoria-accesibilidad.md`.

## 1. Hallazgos de las evaluaciones

| ID | Hallazgo | Origen | Mejora implementada | Commits | Validación automática | Validación con usuarios |
|---|---|---|---|---|---|---|
| T-01 | Una observación guardada no se podía editar ni eliminar (severidad 3) | Heurística H3 | Botones "Editar observación" y "Eliminar observación" con confirmación; el análisis se descarta si cambian los datos | `19d3c62`, `6fcb826`, `133766c` | 13 pruebas de edición y eliminación | Pendiente |
| T-02 | El indicador "1 Configuración / 2 Ejecución" parecía pestañas y no era interactivo (severidad 2) | Heurística H4 | Fases navegables que explican por qué la ejecución está deshabilitada; una sola barra de módulos | `fe3e10c`, `b0f1f49`, `e7e71f9` | Pruebas de navegación y fases (`estructura.test.tsx`) | Pendiente |
| T-03 | Sin ayuda ni guía para quien llega por primera vez (severidad 2) | Heurística H10 | Guía de bienvenida de 4 pasos y botón Ayuda con glosario | `fe3e10c`, `b0f1f49`, `e7e71f9` | Pruebas de bienvenida y ayuda | Pendiente |
| T-04 | Siglas BV y SP sin explicar (severidad 1) | Heurística H2 | Glosario en la Ayuda (mitigado: falta explicarlas en la propia tabla) | `fe3e10c`, `e7e71f9` | Prueba del glosario | Pendiente |
| T-05 | Bordes de campos y botones con contraste 1,40:1 (se exige 3:1) | Auditoría WCAG 1.4.11 | Nuevo color de borde de unos 4,6:1 | `0449121` | Revisión de contraste calculada | Pendiente |
| T-06 | Sin forma de saltar al contenido con el teclado | Auditoría WCAG 2.4.1 | Enlace "Saltar al contenido" | `0449121`, `df8b1ec` | `accesibilidad.test.tsx` | Pendiente |
| T-07 | El diálogo de exportación no recibía ni retenía el foco | Auditoría WCAG 2.4.3 | Foco inicial, tabulación circular y retorno al cerrar | `ac83dba`, `df8b1ec` | `accesibilidad.test.tsx` | Pendiente |
| T-08 | Pestañas de exportación sin flechas ni relaciones ARIA | Auditoría WCAG 4.1.2 | Flechas, Inicio y Fin, y relaciones ARIA | `ac83dba`, `df8b1ec` | `accesibilidad.test.tsx` | Pendiente |
| T-09 | El foco no iba al primer campo con error | Auditoría WCAG 3.3.1 | El foco va al primer campo inválido en todos los formularios | `7c0669b`, `df8b1ec` | `accesibilidad.test.tsx` | Pendiente |
| T-10 | No se anunciaba el resultado de la IA a lectores de pantalla | Auditoría WCAG 4.1.3 | Región `aria-live` | `7c0669b`, `df8b1ec` | Prueba del aviso | Pendiente (sin lector de pantalla real) |

Hallazgos heurísticos **abiertos** y sin mejora implementada: H1 (espera de la IA sin progreso ni cancelar), H5 (datos solo en el navegador), H7 (sin atajos) y H9 (sin explicar por qué la respuesta es "Simulada").

## 2. Requisitos de la guía y de la asignación

| ID | Requisito | Mejora implementada | Commits | Validación automática |
|---|---|---|---|---|
| T-11 | Registrar la satisfacción | Campo de 1 a 5 en el formulario, backend, indicadores y exportaciones | `629a279`, `d473587`, `9d8a127` | Validación, e2e y exportación |
| T-12 | Dashboard interactivo | Pestaña Dashboard con filtros, gráficos y tarjetas de indicadores | `8bc382f`, `516ac4f`, `a9ddbcd`, `4b4d440` | 8 pruebas del dashboard |
| T-13 | Borrador con tareas técnicas | `tareasTecnicas` en el prompt, el esquema, el modo simulado, el editor y las exportaciones | `4a15b41`, `b9a3ca9`, `4669881`, `76db049`, `0e4c32a` | Pruebas del backend y del frontend |
| T-14 | Revisión humana: aceptar, editar o descartar, y registrar decisiones | Botón Descartar e historial de decisiones | `29f4950`, `51e7840`, `0f55217`, `990f48b` | 12 pruebas de decisiones |
| T-15 | Distinguir datos de demostración de resultados reales | Marca en la sesión, aviso y nota en las exportaciones | `1a9a224`, `7d644c4`, `4df507c`, `7969057` | 14 pruebas |
| T-16 | Resumen, clasificación y prioridades con IA | Endpoint y panel de resumen global | `95bc7c0`, `8a1c099`, `3714239`, `33578ce`, `c7d1bf1` | Pruebas unitarias, e2e y de interfaz |
| T-17 | Comparar resultados iniciales y finales | Versión por observación y pantalla de comparación | `672b334`, `7b862c5`, `a77852f`, `cb3988f` | Pruebas de métricas y de pantalla |
| T-18 | Registro de revisión de sprint y cronograma | Pantalla de revisión con comparación del plan de la guía | `5f3f28e`, `056554b`, `b77f53c` | 15 pruebas |
| T-19 | Evaluación con heurísticas, recorrido cognitivo y estándares; propuesta de interfaz | Módulo "Matrices y rediseño" con propuesta de IA en vista aislada | `78c1a86`, `75c3a23`, `fc2dca4`, `44559c0`, `28ebb1a`, `c3e8982` | Pruebas del módulo y del sanitizador |
| T-20 | Plan de evaluación con objetivo, alcance y criterio de éxito | Campos nuevos, consulta en la ejecución y presencia en las exportaciones | `586f5e5`, `66e718f`, `9369833`, `0ebbc05` | Pruebas del plan |
| T-21 | Exportar el **Sprint Backlog** en Markdown y PDF | Título, tabla de Sprint Backlog priorizado y archivos `sprint-backlog-*` | Rama `feature/sprint-6-coherencia-asignacion` | Pruebas de exportación |
| T-22 | Evidencia de SCRUM: Product Backlog y Sprint Backlog | Descarga de la evidencia desde la pestaña Planificación SCRUM | Rama `feature/sprint-6-coherencia-asignacion` | Pruebas de la exportación SCRUM |

## 3. Cómo se completa

1. Apliquen el protocolo con compañeros y registren cada tarea en el asistente con la versión evaluada (inicial o final) y los SUS en su pestaña.
2. En **Evaluación SUS → Comparación inicial / final**, registren las correcciones validadas con su evidencia: esa tabla es la columna *Validación con usuarios* de esta matriz.
3. Actualicen aquí el estado de cada fila con los resultados reales.
