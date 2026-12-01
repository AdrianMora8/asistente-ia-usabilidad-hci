# Asistente IA para Pruebas de Usabilidad

Proyecto integrador de **Interacción Humano–Computador** (Quinto nivel, Carrera de Software, Universidad Técnica de Ambato · período 2026).
Parte del aplicativo *Usability Test Dashboard* y lo extiende con un asistente de IA que convierte las observaciones de una prueba de usabilidad en **historias de usuario, criterios de aceptación y tareas técnicas**, un dashboard de resultados, un módulo SCRUM y la evaluación con el cuestionario SUS. **La persona investigadora siempre decide**: puede editar, aceptar o descartar cada sugerencia.

## Integrantes

> Datos tomados del historial de Git. **El equipo debe confirmar los nombres completos y los usuarios de GitHub** antes de entregar.

| Integrante | Usuario de GitHub | Aportes verificables en el repositorio |
|---|---|---|
| Adrián Mora | `AdrianMora8` (dueño del repositorio) | Convenciones de Git, backlog de producto, mapeo de la plantilla, wireframes Lo-Fi, modelos de respaldo de Gemini, corrección de móvil y verificación final |
| Cristian | `CristianDDGA` (por confirmar) | Backend NestJS: endpoint de IA, prompt, servicio de Gemini, modo simulado y pruebas |
| Matius Benja | (completar) | Frontend React: wizard, observaciones, edición del análisis, prototipos Mid-Fi y Hi-Fi |
| Sebas | `Sebasjach21` (por confirmar) | Exportación a Markdown y PDF, indicadores, pruebas de integración y guion de la presentación |
| Oscar Riofrio | (completar) | Integración de los pull requests de los sprints 2 a 4 |

**Docente:** Ing. José Caiza, Mg.

### Uso de asistencia de IA en el desarrollo

La rama `feature/sprint-5-satisfaccion-scrum` se desarrolló con asistencia de Claude (Anthropic). Esos commits llevan el trailer `Co-Authored-By: Claude` y, por la configuración de Git de la computadora usada, aparecen con el autor `CristianDDGA`. Cada integrante debe poder explicar ese código en la defensa.

## Qué incluye

| Módulo | Qué hace |
|---|---|
| **Plan de evaluación** | Wizard de 3 pasos: proyecto, participantes codificados (P1, P2…) y guion de tareas. Cada evaluación define su **objetivo y alcance** y el **criterio de éxito** de cada tarea; el plan se consulta durante la ejecución y se incluye en las exportaciones |
| **Registro** | Por participante y tarea: versión evaluada, resultado, tiempo, errores, satisfacción (1–5) y comentario. Se puede editar y eliminar |
| **Asistente IA** | Por observación genera historia de usuario, criterios de aceptación, **tareas técnicas**, severidad, prioridad y recomendación. Se **acepta, edita o descarta**, y cada decisión queda registrada |
| **Dashboard** | Efectividad, eficiencia, errores y satisfacción, con filtros por participante y tarea, gráficos, problemas frecuentes y decisiones sobre la IA. Incluye un **resumen global con IA** (resumen, categorías, prioridades y recomendaciones) que se puede editar o descartar |
| **Exportación del Sprint Backlog** | Sprint Backlog priorizado (historias, tareas técnicas, prioridades y criterios de aceptación) en **Markdown** (casillas para GitHub Issues) y **PDF** con indicadores |
| **Planificación SCRUM** | Product Backlog priorizado, tablero Kanban por sprint (Sprint Backlog), exportación de la evidencia en Markdown, **revisión del sprint** (entregado y pendiente), retrospectiva y comparación del cronograma de la guía con el trabajo realizado |
| **Matrices y rediseño** | Para evaluar una interfaz externa: **matriz heurística de Nielsen**, **recorrido cognitivo**, **accesibilidad y estándares (WCAG 2.2)** y una **propuesta de interfaz con IA** (cambios justificados y prototipo de pantalla en una vista aislada). El sistema evaluado no entra en la aplicación: el equipo lo recorre y registra lo encontrado. Exporta un informe en Markdown |
| **Evaluación SUS y comparación** | Cuestionario SUS (0–100) y **comparación entre la versión inicial y la final** (éxito, tiempo promedio y mediano, errores, satisfacción y SUS), con contexto, limitaciones y correcciones validadas; descargable en Markdown |

Si la IA falla o no hay clave, el sistema **sigue funcionando** con una respuesta simulada por palabras clave (se rotula "Simulado").

## Requisitos

- **Node.js 20 o superior** y npm (probado con Node 26.8 y npm 11).
- Opcional: una clave de la API de Google Gemini para usar la IA real.

## Instalación

```powershell
git clone https://github.com/AdrianMora8/asistente-ia-usabilidad-hci.git
cd asistente-ia-usabilidad-hci

cd backend
npm install
copy .env.example .env

cd ..\frontend
npm install
copy .env.example .env
```

### Variables de entorno

| Archivo | Variable | Descripción |
|---|---|---|
| `backend/.env` | `PORT` | Puerto del backend (por defecto `3000`) |
| `backend/.env` | `GEMINI_API_KEY` | Clave de Gemini. **Vacía = modo simulado** |
| `backend/.env` | `GEMINI_MODEL` | Modelo principal (por defecto `gemini-flash-latest`) |
| `frontend/.env` | `VITE_API_URL` | URL del backend (por defecto `http://localhost:3000`) |

> Los archivos `.env` están en `.gitignore`. **Nunca subas una clave real al repositorio**; los `.env.example` no la contienen.

## Ejecución

Abre dos terminales.

```powershell
# Terminal 1: backend en http://localhost:3000
cd backend
npm run start
```

```powershell
# Terminal 2: frontend en http://localhost:5173
cd frontend
npm run dev
```

Abre <http://localhost:5173>. Para ver un recorrido rápido pulsa **Cargar ejemplo**: carga **datos de demostración**, marcados con un aviso y señalados en las exportaciones. Antes de registrar pruebas reales pulsa **Empezar con datos reales**.

## Pruebas y verificación

```powershell
cd backend
npm test                 # pruebas unitarias
npm run test:e2e         # pruebas del endpoint
npm run build

cd ..\frontend
npm test                 # pruebas de componentes, estado y accesibilidad
npm run lint
npm run build
npm run verificar:contrato   # con el backend encendido: comprueba el contrato de la API
```

## Estructura del repositorio

```text
backend/            API NestJS (AiModule: controlador, servicios, prompt, DTO)
frontend/           Aplicación React + TypeScript (Vite)
  src/features/     configuracion, ejecucion, dashboard, export, scrum, evaluacion
  src/state/        estado de la sesión y persistencia local
  scripts/          verificación del contrato frontend ↔ backend
docs/
  arquitectura.md           componentes, flujo de datos, persistencia e integración de IA
  auditoria-accesibilidad.md
  evaluacion/               protocolo de pruebas, evaluación heurística y cuestionario SUS
  product-backlog.md, sprint1-backlog.md, sprints-finales/   backlog y sprints
  wireframes-lofi.md, diseno-fidelidades.md, img/            prototipos Lo-Fi, Mid-Fi y Hi-Fi
  pruebas-integracion.md, evidencias/                        pruebas y evidencias
  referencias/              plantilla Excel original y documentos rectores
```

## Documentación

- [Arquitectura](docs/arquitectura.md), incluida la justificación del modelo de IA.
- [Convenciones de Git](docs/convenciones-git.md): GitFlow, commits y pull requests.
- [Protocolo de pruebas](docs/evaluacion/protocolo-pruebas.md), [evaluación heurística](docs/evaluacion/evaluacion-heuristica.md) y [cuestionario SUS](docs/evaluacion/cuestionario-sus.md).
- [Auditoría de accesibilidad](docs/auditoria-accesibilidad.md).
- [Cumplimiento de la asignación](docs/cumplimiento-asignacion.md): requisitos y entregables, con su estado y lo que falta.
- [Matriz de trazabilidad](docs/trazabilidad.md): hallazgos, mejoras implementadas, commits y validación.
- [Guion para evaluar una interfaz externa](docs/evaluacion/guion-evaluacion-sistema-externo.md): qué método se hace en qué pantalla y cómo presentarlo.
- [Guía de la exposición](docs/guia-exposicion.md): qué se hizo, relación con los temas del curso, guion de la demo y preguntas probables.
- [Prototipos Lo-Fi / Mid-Fi / Hi-Fi](docs/diseno-fidelidades.md).

## Privacidad

- Los participantes se identifican solo con un código (P1, P2…) y un perfil general; no se registran nombres.
- A Gemini solo se envían los datos de la observación (código del participante, perfil, tarea, resultado, tiempo, errores, satisfacción y comentario). La clave vive solo en el backend.
- Los datos de la sesión, el SCRUM y el SUS se guardan en el **navegador** (`localStorage`); no hay base de datos ni cuentas de usuario.

## Limitaciones conocidas

- Los datos se guardan solo en el navegador de esa computadora: no hay copia de respaldo ni sincronización.
- Una sola evaluación a la vez: la guía pide crear y consultar varias y esta versión solo maneja una (se reinicia la sesión para empezar otra).
- No hay autenticación, límite de peticiones ni despliegue en producción; el CORS del backend está fijo a `localhost:5173`.
- El resumen global usa como máximo las primeras 50 observaciones.

## Versión evaluable

- **Rama:** `main`
- **Etiqueta:** `v1.0.0-entrega`. Para ver su hash: `git rev-parse v1.0.0-entrega^{commit}`.
- **Aplicativo desplegado:** no aplica; se ejecuta con las instrucciones de este documento.
- **Prototipo:** capturas en `docs/img/` y descripción en `docs/diseno-fidelidades.md`.
