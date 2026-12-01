# Matriz de trazabilidad

Relaciona cada **hallazgo o requisito** con la **mejora implementada**, los **commits** que la contienen y su **validación**. Responde al entregable "matriz de trazabilidad entre los hallazgos, las mejoras implementadas y su validación" de la asignación.

**Cómo leerla.** La columna *Validación automática* indica las pruebas del repositorio que verifican la mejora. La columna *Validación con usuarios* queda **pendiente** mientras el equipo no aplique las pruebas del protocolo (`docs/evaluacion/protocolo-pruebas.md`) y registre sus resultados en la pestaña "Comparación inicial / final": no se marcó como validado nada que no lo esté.

Los hashes pertenecen a la rama principal. Los hallazgos H# son los de `docs/evaluacion/evaluacion-heuristica.md` y las auditorías de `docs/auditoria-accesibilidad.md`.

## 1. Hallazgos de las evaluaciones

| ID | Hallazgo | Origen | Mejora implementada | Commits | Validación automática | Validación con usuarios |
|---|---|---|---|---|---|---|
| T-01 | Una observación guardada no se podía editar ni eliminar (severidad 3) | Heurística H3 | Botones "Editar observación" y "Eliminar observación" con confirmación; el análisis se descarta si cambian los datos | `f926b50`, `4ceb871`, `0b23b63` | 13 pruebas de edición y eliminación | Pendiente |
| T-02 | El indicador "1 Configuración / 2 Ejecución" parecía pestañas y no era interactivo (severidad 2) | Heurística H4 | Fases navegables que explican por qué la ejecución está deshabilitada; una sola barra de módulos | `1314602`, `566ec66`, `822fd3e` | Pruebas de navegación y fases (`estructura.test.tsx`) | Pendiente |
| T-03 | Sin ayuda ni guía para quien llega por primera vez (severidad 2) | Heurística H10 | Guía de bienvenida de 4 pasos y botón Ayuda con glosario | `1314602`, `566ec66`, `822fd3e` | Pruebas de bienvenida y ayuda | Pendiente |
| T-04 | Siglas BV y SP sin explicar (severidad 1) | Heurística H2 | Glosario en la Ayuda (mitigado: falta explicarlas en la propia tabla) | `1314602`, `822fd3e` | Prueba del glosario | Pendiente |
| T-05 | Bordes de campos y botones con contraste 1,40:1 (se exige 3:1) | Auditoría WCAG 1.4.11 | Nuevo color de borde de unos 4,6:1 | `a0368d6` | Revisión de contraste calculada | Pendiente |
| T-06 | Sin forma de saltar al contenido con el teclado | Auditoría WCAG 2.4.1 | Enlace "Saltar al contenido" | `a0368d6`, `0170e7a` | `accesibilidad.test.tsx` | Pendiente |
| T-07 | El diálogo de exportación no recibía ni retenía el foco | Auditoría WCAG 2.4.3 | Foco inicial, tabulación circular y retorno al cerrar | `f39aaeb`, `0170e7a` | `accesibilidad.test.tsx` | Pendiente |
| T-08 | Pestañas de exportación sin flechas ni relaciones ARIA | Auditoría WCAG 4.1.2 | Flechas, Inicio y Fin, y relaciones ARIA | `f39aaeb`, `0170e7a` | `accesibilidad.test.tsx` | Pendiente |
| T-09 | El foco no iba al primer campo con error | Auditoría WCAG 3.3.1 | El foco va al primer campo inválido en todos los formularios | `ba03560`, `0170e7a` | `accesibilidad.test.tsx` | Pendiente |
| T-10 | No se anunciaba el resultado de la IA a lectores de pantalla | Auditoría WCAG 4.1.3 | Región `aria-live` | `ba03560`, `0170e7a` | Prueba del aviso | Pendiente (sin lector de pantalla real) |

Hallazgos heurísticos **abiertos** y sin mejora implementada: H1 (espera de la IA sin progreso ni cancelar), H5 (datos solo en el navegador), H7 (sin atajos) y H9 (sin explicar por qué la respuesta es "Simulada").

## 2. Requisitos de la guía y de la asignación

| ID | Requisito | Mejora implementada | Commits | Validación automática |
|---|---|---|---|---|
| T-11 | Registrar la satisfacción | Campo de 1 a 5 en el formulario, backend, indicadores y exportaciones | `889a8f8`, `334b06e`, `bfa1a84` | Validación, e2e y exportación |
| T-12 | Dashboard interactivo | Pestaña Dashboard con filtros, gráficos y tarjetas de indicadores | `ae45395`, `132ddc2`, `b908bb8`, `79c3068` | 8 pruebas del dashboard |
| T-13 | Borrador con tareas técnicas | `tareasTecnicas` en el prompt, el esquema, el modo simulado, el editor y las exportaciones | `4e206f1`, `403b6a7`, `b0c653c`, `548d21a`, `304cd92` | Pruebas del backend y del frontend |
| T-14 | Revisión humana: aceptar, editar o descartar, y registrar decisiones | Botón Descartar e historial de decisiones | `5b3a46d`, `d195ddd`, `94314bb`, `5f9c0b2` | 12 pruebas de decisiones |
| T-15 | Distinguir datos de demostración de resultados reales | Marca en la sesión, aviso y nota en las exportaciones | `a2b4856`, `2f20788`, `5acd08c`, `4f378c9` | 14 pruebas |
| T-16 | Resumen, clasificación y prioridades con IA | Endpoint y panel de resumen global | `a6e24c9`, `c176b6c`, `04aa553`, `d281881`, `206f80d` | Pruebas unitarias, e2e y de interfaz |
| T-17 | Comparar resultados iniciales y finales | Versión por observación y pantalla de comparación | `e50f0c3`, `2416d8e`, `be5ab5f`, `bba3115` | Pruebas de métricas y de pantalla |
| T-18 | Registro de revisión de sprint y cronograma | Pantalla de revisión con comparación del plan de la guía | `dfd6ac3`, `edf6400`, `524ca7e` | 15 pruebas |
| T-19 | Evaluación con heurísticas, recorrido cognitivo y estándares; propuesta de interfaz | Módulo "Matrices y rediseño" con propuesta de IA en vista aislada | `71679a7`, `ffbd215`, `2748603`, `c7ccac3`, `cf9efb2`, `1750ccc` | Pruebas del módulo y del sanitizador |
| T-20 | Plan de evaluación con objetivo, alcance y criterio de éxito | Campos nuevos, consulta en la ejecución y presencia en las exportaciones | `6f08ac1`, `24c5076`, `d19ddab`, `9a0c546` | Pruebas del plan |
| T-21 | Exportar el **Sprint Backlog** en Markdown y PDF | Título, tabla de Sprint Backlog priorizado y archivos `sprint-backlog-*` | `dc104d3`, `1157c19` | Pruebas de exportación |
| T-22 | Evidencia de SCRUM: Product Backlog y Sprint Backlog | Documento `docs/scrum/evidencia-scrum.md` en el repositorio (el módulo se retiró de la aplicación porque SCRUM es la metodología del equipo y no una función del producto) | `fd3e2f1` | Revisión del documento |

## 3. Cómo se completa

1. Apliquen el protocolo con compañeros y registren cada tarea en el asistente con la versión evaluada (inicial o final) y los SUS en su pestaña.
2. En **Evaluación SUS → Comparación inicial / final**, registren las correcciones validadas con su evidencia: esa tabla es la columna *Validación con usuarios* de esta matriz.
3. Actualicen aquí el estado de cada fila con los resultados reales.
