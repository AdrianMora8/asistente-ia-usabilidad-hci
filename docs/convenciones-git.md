# Convenciones de Git y flujo de trabajo (GitFlow)

## Ramas
- `master` (o `main`): siempre estable, deploy-ready. Nunca se trabaja directo aquí.
- `develop`: rama de integración. Todas las features se fusionan aquí primero.
- `feature/<issue-id>-descripcion-corta`: una por tarea/Issue. Ej. `feature/12-endpoint-ai-module`.

## Commits
Prefijo obligatorio + descripción corta en imperativo:
- `feat:` nueva funcionalidad
- `fix:` corrección de bug
- `docs:` cambios de documentación
- `test:` agregar o corregir tests
- `refactor:` cambio de código sin alterar comportamiento
- `chore:` tareas de mantenimiento (configs, dependencias)

Ejemplo: `feat: agregar endpoint POST /observaciones/analizar`

## Pull Requests
- Título claro, descripción con contexto de qué y por qué.
- Siempre incluir `Closes #<issue-id>` para que el Issue se cierre automáticamente al fusionar.
- Destino: `develop` (nunca `master` directo).
- Revisión antes de fusionar cuando el equipo esté completo (Sprint 2+).

## Kanban (GitHub Projects)
Columnas: **To Do → In Progress → Review → Done**. Cada Issue representa una tarea con criterios de aceptación verificables (ver `sprint1-backlog.md` como ejemplo de formato).
