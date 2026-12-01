# Asistente IA para Pruebas de Usabilidad

Proyecto integrador de **Interacción Humano–Computador** (Quinto nivel, Carrera de Software, Universidad Técnica de Ambato · período 2026).
Parte del aplicativo *Usability Test Dashboard* y lo extiende con un asistente de IA que convierte las observaciones de una prueba de usabilidad en **historias de usuario, criterios de aceptación y tareas técnicas**, un dashboard de resultados, un módulo SCRUM y la evaluación con el cuestionario SUS. **La persona investigadora siempre decide**: puede editar, aceptar o descartar cada sugerencia.

## Integrantes

| Integrante | Usuario de GitHub | Aportes verificables en el repositorio |
|---|---|---|
| Ango Andrango Cristian Alonso | `CristianDDGA` | Backend NestJS: endpoint de IA, prompt, servicio de Gemini, modo simulado y pruebas |
| Jacho Ulcuango Julio Sebastian | `Sebasjach21` | Exportación a Markdown y PDF, indicadores, pruebas de integración y guion de la presentación |
| Morales Aigaje Matias Benjamin | `MatiusJBG` | Frontend React: wizard, observaciones, edición del análisis, prototipos Mid-Fi y Hi-Fi |
| Riofrio Mora Oscar Adrian | `AdrianMora8` (dueño del repositorio) | Convenciones de Git, backlog de producto, mapeo de la plantilla, wireframes Lo-Fi, modelos de respaldo de Gemini, corrección de móvil, integración de los pull requests de los sprints 2 a 4 y verificación final |

**Docente:** Ing. José Rubén Caiza Caizabuano, Mg.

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
| **Matrices y rediseño** | Para evaluar una interfaz externa: **matriz heurística de Nielsen**, **recorrido cognitivo**, **accesibilidad y estándares (WCAG 2.2)** y una **propuesta de interfaz con IA** (cambios justificados y prototipo de pantalla en una vista aislada). El sistema evaluado no entra en la aplicación: el equipo lo recorre y registra lo encontrado. Exporta un informe en Markdown |
| **Analizar página** | En la pestaña «Analizar página» de Matrices y rediseño: pega una URL (o el HTML de la página, o recorre un sitio con inicio de sesión en una ventana de Chrome o Edge) y la aplicación la revisa con WCAG 2.2 y las heurísticas de Nielsen. Llena sola la matriz heurística y la de accesibilidad con la evidencia de cada problema, guarda la estructura de cada pantalla (menú, tablas, botones) y sugiere tareas para la prueba con personas. Es una revisión de expertos: no inventa participantes ni resultados |
| **Propuesta por pantalla** | Una propuesta de interfaz por cada pantalla analizada, que conserva su menú, tablas y botones. «Generar las N pantallas» las crea todas y, con varias pantallas, el menú de la vista previa lleva a la propuesta de cada una |
| **Trazabilidad** | Hallazgo → historia de usuario → mejora → validación. Cada mejora tiene estado y referencia (issue o commit); solo puede quedar «validada» si hay observaciones reales de la versión final |
| **Evaluación SUS y comparación** | Cuestionario SUS (0–100) y **comparación entre la versión inicial y la final** (éxito, tiempo promedio y mediano, errores, satisfacción y SUS), con contexto, limitaciones y correcciones validadas; descargable en Markdown |

**Metodología.** El equipo desarrolló el proyecto con SCRUM. Su evidencia (Product Backlog, Sprint Backlog de cada sprint, revisiones y retrospectivas) está en [docs/scrum/evidencia-scrum.md](docs/scrum/evidencia-scrum.md); no es una función de la aplicación.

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
| `backend/.env` | `ALLOW_PRIVATE_URLS` | Opcional. Con `true` el análisis de páginas acepta direcciones locales y el modo navegador desde otros equipos. Déjalo sin definir salvo que sepas lo que haces |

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

## Analizar una página

**Pantalla principal.** Al abrir la aplicación solo hay una caja: pega la dirección de una página y pulsa **Analizar página**. La aplicación la revisa y muestra, en una sola pantalla de resultados, los **problemas** encontrados (con evidencia y mejora), la **accesibilidad** (WCAG 2.2), la **propuesta de interfaz**, el **backlog** de historias de usuario, la **trazabilidad** y la **exportación** (Markdown y PDF). No hay formularios de configuración ni de observaciones.

El backlog tiene una historia por problema, con criterios de aceptación y tareas técnicas; la IA las redacta y tú decides: **aceptas o descartas** cada una (las descartadas no se exportan). No inventa participantes ni resultados de pruebas: lo que sale es una revisión de expertos.

El registro manual de pruebas con personas (asistente de configuración, observaciones, dashboard y cuestionario SUS) ya no aparece en la pantalla, pero sigue en el código: se abre con `http://localhost:5173/?modo=manual`.

**Con más control** (sitio con login, HTML pegado, varias pantallas): abre «Más formas de analizar» bajo la caja. En el modo manual (`?modo=manual`) está en **Matrices y rediseño → Analizar página**.

- **Más opciones** (bajo la caja): *Renderizar con navegador* ejecuta el JavaScript de la página y mide contraste y tamaño de los controles; *Permitir dirección local* acepta `localhost`. Ambas solo funcionan en tu equipo.
- **Con inicio de sesión (navegador):** *Abrir navegador* muestra una ventana de Chrome o Edge; **inicias sesión tú** (la aplicación no escribe ni guarda contraseñas). *Capturar pantallas* recorre los enlaces del mismo sitio (solo navegación, sin pulsar botones ni enviar formularios) y analiza cada pantalla; los datos de las tablas se reemplazan por «[dato]». La opción *Solo la pantalla que tengo abierta* analiza una sola.
- **Pegar HTML:** respaldo para páginas con login (`copy(document.documentElement.outerHTML)` en la consola del navegador).

Volver a analizar una pantalla actualiza sus hallazgos automáticos. El botón *Cargar ejemplo de AutoSolución* precarga los hallazgos de una pantalla de acceso real para recorrer el flujo sin analizar nada.

**Seguridad.** La renderización, las direcciones locales y la ventana de navegador solo se aceptan desde el mismo equipo (conexión desde `localhost`, sin proxy y con `Host` local); en un servidor remoto se rechazan con 403 salvo `ALLOW_PRIVATE_URLS=true`. Las direcciones privadas, `localhost` y los metadatos de nube se rechazan siempre que no se pida expresamente lo contrario, y cada redirección se valida de nuevo.

**Límites.** Sin navegador el análisis es estático: no mide contraste ni tamaño de controles. Requiere Google Chrome o Microsoft Edge instalados para los modos con navegador (se usa `playwright-core`, que no descarga otro navegador). Las pantallas sin problemas registrados no se rediseñan.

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
backend/            API NestJS (AiModule: controlador, servicios, prompt, DTO · PaginaModule: análisis de páginas y navegador)
frontend/           Aplicación React + TypeScript (Vite)
  src/features/     configuracion, ejecucion, dashboard, export, evaluacion, matrices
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

## Créditos

El análisis automático de páginas, la captura con navegador, la propuesta por pantalla con vista previa navegable, la trazabilidad y el ejemplo de AutoSolución se adaptaron de las ideas de [usability-test-dashboard-2](https://github.com/juANO2202/usability-test-dashboard-2) (Express + React) a esta arquitectura (NestJS + React/TypeScript) y a su diseño.

## Privacidad

- Los participantes se identifican solo con un código (P1, P2…) y un perfil general; no se registran nombres.
- Al analizar una página, la dirección y el HTML se envían solo al backend local; a Gemini solo llega, al pedir una propuesta, la estructura de la pantalla (menú, encabezados, nombres de campos y botones, columnas de tablas) y los hallazgos. Las tablas capturadas con el navegador llevan «[dato]» en lugar de datos reales.
- A Gemini solo se envían los datos de la observación (código del participante, perfil, tarea, resultado, tiempo, errores, satisfacción y comentario). La clave vive solo en el backend.
- Los datos de la sesión, el SUS, las matrices y las pantallas analizadas se guardan en el **navegador** (`localStorage`); no hay base de datos ni cuentas de usuario.

## Limitaciones conocidas

- Los datos se guardan solo en el navegador de esa computadora: no hay copia de respaldo ni sincronización.
- Una sola evaluación a la vez: la guía pide crear y consultar varias y esta versión solo maneja una (se reinicia la sesión para empezar otra).
- No hay autenticación, límite de peticiones ni despliegue en producción; el CORS del backend está fijo a `localhost:5173`.
- El resumen global usa como máximo las primeras 50 observaciones.

## Versión evaluable

- **Rama:** `main`
- **Etiqueta:** `v1.0.1-entrega`. Para ver su hash: `git rev-parse v1.0.1-entrega^{commit}`.
- **Aplicativo desplegado:** no aplica; se ejecuta con las instrucciones de este documento.
- **Prototipo:** capturas en `docs/img/` y descripción en `docs/diseno-fidelidades.md`.
