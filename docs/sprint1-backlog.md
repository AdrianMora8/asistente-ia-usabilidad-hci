# Sprint 1 — Backlog

Sprint 1 de 4. Objetivo: repositorio y flujo de trabajo del equipo listos, backlog priorizado, y wireframes Lo-Fi del módulo de observaciones.

---

## Épica 1: Setup de proyecto

### #1 — Configurar estructura monorepo y .gitignore
**Como** equipo de desarrollo, **quiero** una estructura de carpetas clara (`backend/`, `frontend/`, `docs/`), **para** que cada quien sepa dónde trabajar desde el día 1.
- [x] Carpetas `backend/`, `frontend/`, `docs/` creadas
- [x] `.gitignore` cubre `node_modules`, `.env`, `dist`, `build`
- [x] `.env.example` documentado (sin valores reales) — `backend/.env.example`

### #2 — Configurar tablero Kanban en GitHub Projects
**Como** Scrum Master del equipo, **quiero** un tablero con columnas To Do / In Progress / Review / Done, **para** visualizar el avance de cada Sprint.
- [ ] Proyecto creado y vinculado al repo *(pendiente: requiere acción en GitHub, esperando aprobación de push)*
- [ ] Columnas: To Do, In Progress, Review, Done
- [ ] Automatización: mover a Done cuando el Issue se cierra

### #3 — Documentar convención de commits y ramas (GitFlow)
**Como** integrante del equipo, **quiero** una convención clara de ramas y commits, **para** evitar conflictos y mantener trazabilidad.
- [x] Rama `develop` estable como base de features — documentado en `docs/convenciones-git.md`
- [x] Convención `feature/<issue-id>-descripcion-corta`
- [x] Convención de commits (ej. `feat:`, `fix:`, `docs:`)
- [x] PRs deben incluir `Closes #ID`

---

## Épica 2: Backlog y planificación

### #4 — Trasladar plantilla de observación a historias de usuario formales
**Como** Product Owner, **quiero** que el flujo "Registro de observación → Hallazgos y mejoras" de la plantilla Excel se traduzca a historias de usuario del sistema, **para** que el desarrollo tenga requisitos claros.
- [x] Cada columna de la plantilla (Participante, Tarea, Problema, Severidad, Mejora) mapeada a un campo del modelo de datos — `docs/mapeo-plantilla-modelo.md`
- [x] Documento de mapeo plantilla → modelo de datos en `docs/`

### #5 — Priorizar backlog (Business Value / Story Points)
**Como** Product Owner, **quiero** el backlog priorizado con Business Value y Story Points, **para** decidir qué se construye en qué Sprint.
- [x] Todas las historias listadas — `docs/product-backlog.md` (10 historias, HU01-HU10)
- [x] Cociente de decisión calculado (Business Value / Story Points)
- [x] Backlog ordenado por prioridad, con asignación a Sprint 2/3/4

---

## Épica 3: Diseño Lo-Fi

### #6 — Wireframe: Wizard fase Configuración
**Como** investigador de usabilidad, **quiero** un wireframe de la fase de configuración del plan de prueba, **para** validar la arquitectura de información antes de codificar.
- [x] Pantallas: datos del proyecto, participantes, tareas del guion — `docs/wireframes-lofi.md`
- [x] Flujo de navegación entre pasos del wizard documentado

### #7 — Wireframe: Wizard fase Ejecución — módulo de observaciones
**Como** investigador de usabilidad, **quiero** un wireframe del módulo donde registro observaciones durante la prueba, **para** validar que se capturan los campos clave (tarea, éxito, tiempo, errores, comentarios).
- [x] Formulario de registro de observación (campos de la plantilla Excel)
- [x] Vista de lista de observaciones registradas

### #8 — Wireframe: Flujo "observación → sugerencia IA → edición → export"
**Como** investigador de usabilidad, **quiero** ver en wireframe cómo se transforma una observación en una historia de usuario sugerida por IA, editable antes de exportar, **para** validar que conservo el control sobre el contenido final.
- [x] Estado: observación capturada (sin procesar)
- [x] Estado: sugerencia IA generada (visualmente diferenciada del contenido humano)
- [x] Estado: edición manual habilitada
- [x] Estado: listo para exportar (MD / PDF)

---

## Ejecución
Sprint 1 completo (Issues #1-#8). El Sprint 2 arranca con tareas repartidas entre los 4 integrantes.
