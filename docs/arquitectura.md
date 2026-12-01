# Arquitectura

Documento de arquitectura del *Asistente IA para Pruebas de Usabilidad*: componentes, flujo de datos, persistencia e integración de IA.

## 1. Visión general

Aplicación de dos capas con **TypeScript en ambas** y un contrato de tipos que se mantiene a mano en las dos (`backend/src/ai/ai.types.ts` y `frontend/src/types/contrato.ts`); el script `npm run verificar:contrato` lo comprueba contra un backend encendido.

```mermaid
flowchart LR
  subgraph Navegador["Navegador (React + Vite)"]
    UI["Pantallas<br/>configuración · ejecución · dashboard<br/>exportación · SUS · matrices"]
    Estado["Estado de la sesión<br/>(reducer + localStorage)"]
    UI <--> Estado
  end
  subgraph API["Backend (NestJS)"]
    Ctrl["AiController<br/>POST /ai/analizar-observacion"]
    DTO["DTO + ValidationPipe<br/>(class-validator)"]
    Svc["AiService<br/>valida y completa la respuesta"]
    Gem["GeminiService<br/>prompt + JSON estricto"]
    Mock["Sintetizador simulado<br/>(palabras clave)"]
    Ctrl --> DTO --> Svc
    Svc --> Gem
    Svc --> Mock
  end
  UI -- "JSON" --> Ctrl
  Gem -- "HTTPS" --> Google["API de Google Gemini"]
```

## 2. Backend (NestJS 11)

| Pieza | Archivo | Responsabilidad |
|---|---|---|
| `AiModule` | `backend/src/ai/ai.module.ts` | Encapsula toda la lógica de IA |
| `AiController` | `ai.controller.ts` | `POST /ai/analizar-observacion`, `POST /ai/resumen-evaluacion`, `POST /ai/propuesta-interfaz` y `GET /health` (en `AppController`) |
| DTO | `dto/analizar-observacion.dto.ts` | Valida la entrada: tipos, rangos y longitudes. El `ValidationPipe` rechaza campos desconocidos (`forbidNonWhitelisted`) |
| `AiService` | `ai.service.ts` | Orquesta: pide el análisis a Gemini, **valida cada campo** y rellena lo que falte desde el modo simulado |
| `GeminiService` | `gemini.service.ts` | Llama a la API de Gemini con tiempo límite y modelos de respaldo |
| Prompt | `prompts/system-prompt.ts` | Instrucciones restrictivas: solo JSON, claves exactas, sin inventar datos |
| Sintetizador | `mock-synthesizer.ts` | Respuesta determinista por palabras clave cuando no hay IA |
| `PaginaModule` | `backend/src/pagina/` | Analiza una página (URL, HTML o navegador) sin IA: `POST /pagina/analizar` y `/pagina/navegador/*` |

### Contrato de la API

Entrada (`AnalizarObservacionDto`): `participanteId`, `perfilParticipante?`, `tareaId`, `tareaDescripcion?`, `resultado` (`si` · `con_ayuda` · `no`), `tiempoSegundos` (0–3600), `numeroErrores` (0–100), `satisfaccion?` (1–5), `comentario` (3–1000 caracteres), `problemaDetectado?`.

Salida (`AnalisisResultado`): `origen` (`gemini` · `mock`), `historiaUsuario`, `criteriosAceptacion[]`, `tareasTecnicas[]`, `severidad`, `prioridad` (`alta` · `media` · `baja`) y `recomendacion`.

### Resumen global de la evaluación

`POST /ai/resumen-evaluacion` recibe de 1 a 50 observaciones (código del participante, tarea, resultado, tiempo, errores, satisfacción, comentario, problema y severidad revisada) y devuelve `origen`, `resumen`, `categorias[{nombre, cantidad}]`, `prioridades[]` y `recomendaciones[]`. Usa su propio prompt (`prompts/system-prompt-resumen.ts`), el mismo mecanismo de modelos de respaldo y la misma validación campo por campo; si Gemini falla, `resumen-synthesizer.ts` calcula un resumen determinista con los mismos datos (conteos, tasa de éxito, categorías por palabras clave).

### Propuesta de interfaz

`POST /ai/propuesta-interfaz` recibe el sistema evaluado, los hallazgos de la evaluación heurística (con severidad de 0 a 4), los criterios de accesibilidad incumplidos y las tareas con problemas, y devuelve `resumen`, `cambios[{problema, cambio, principio}]` y `prototipo{titulo, html}`. Como el HTML lo genera un modelo, se trata como entrada no confiable:

1. El prompt (`prompts/system-prompt-propuesta.ts`) prohíbe JavaScript, imágenes y enlaces externos.
2. `sanitizar-html.ts` elimina scripts, iframes, svg, atributos de eventos, enlaces que no sean internos (`#`), `@import` y `url()` externos, y repite la limpieza hasta que el resultado no cambia (evita evasiones como `<scr<script>…`). Si el HTML supera los 40 000 caracteres o queda inútil, se usa el modo simulado.
3. El frontend lo muestra en un `iframe` con `sandbox` vacío y una política CSP (`default-src 'none'`), por lo que no ejecuta scripts, no carga recursos y no envía formularios.

El modo simulado (`propuesta-synthesizer.ts`) genera de forma determinista una pantalla de referencia (inicio de sesión o panel) que aplica los hallazgos: mensaje de estado, error claro, cancelar, ayuda, etiquetas, foco visible y contraste. El nombre del sistema se escapa antes de insertarlo.

### Análisis de páginas (`PaginaModule`)

| Pieza | Archivo | Responsabilidad |
|---|---|---|
| Analizador | `analizador.ts` | Lee el HTML con un analizador propio (sin dependencias) y comprueba etiquetas, `alt`, idioma, título, `viewport`, encabezados, nombres accesibles, `autocomplete`, recuperación de contraseña, regiones de estado y puntos de referencia. Cada hallazgo cita su evidencia, su heurística de Nielsen, su criterio WCAG 2.2 y su mejora. Lo que no puede medir queda «sin verificar» |
| Descarga segura | `descarga.ts` | Solo `http`/`https`, sin credenciales en la URL, rechaza redes privadas, `localhost` y metadatos de nube, revalida cada redirección, limita a 2 MB y 12 s |
| Navegador | `navegador.ts` | `playwright-core` con Chrome o Edge del equipo. Mide contraste y tamaño de controles dentro de la página. Con ventana visible la persona inicia sesión sola; la sesión vive en memoria y nunca se guardan contraseñas. Solo navega por enlaces `GET` del mismo sitio |
| Servicio y controlador | `pagina.service.ts`, `pagina.controller.ts` | Mezcla los modos y exige que la petición venga del mismo equipo para renderizar, direcciones locales y navegador |

`POST /pagina/analizar` recibe `url` o `html` (más `renderizar` y `permitirLocal`) y devuelve el tipo de página, la instantánea de la pantalla (menú, encabezados, campos, botones y tablas), los hallazgos, los 17 criterios WCAG con su estado, las tareas sugeridas y las advertencias. El frontend convierte el resultado en filas de las matrices (`features/matrices/analisis.ts`) sin pisar lo que la persona escribió a mano. La estructura de cada pantalla viaja en el campo opcional `estructura` de `POST /ai/propuesta-interfaz` para que el prototipo conserve su menú, tablas y botones.

La vista previa de la propuesta es **navegable** cuando hay varias pantallas: el `iframe` usa `sandbox="allow-scripts"` (sin `allow-same-origin`) y una CSP que solo admite un guion por su huella SHA-256, que avisa a la página qué opción del menú se pulsó (`postMessage`, verificando el origen del mensaje). El archivo que se descarga nunca lleva ese guion.

### Flujo de una petición de análisis

1. El frontend envía la observación.
2. El `ValidationPipe` valida el cuerpo; si es inválido responde **400**.
3. `AiService` calcula primero la respuesta simulada (`base`).
4. Si hay `GEMINI_API_KEY`, `GeminiService` la consulta con el modelo configurado y, si falla, con dos modelos de respaldo (`gemini-flash-lite-latest` y `gemini-3.5-flash-lite`). Cada intento tiene un tiempo límite de 25 s.
5. La respuesta se parsea como JSON (se tolera un bloque de código) y **cada campo se valida**: listas de 1 a 5 textos no vacíos, niveles solo `alta`/`media`/`baja`. Lo inválido o ausente se reemplaza por el valor simulado.
6. Si Gemini no aporta nada útil, se devuelve la respuesta simulada con `origen: "mock"`. **El endpoint nunca falla por culpa de la IA.**

## 3. Integración de la IA

### Ingeniería de prompt

- **Instrucción de sistema restrictiva** (`SYSTEM_PROMPT`): analista de UX, una sola observación por petición, responder únicamente con JSON, claves exactas, formato "Como…, quiero…, para…", 2 a 5 criterios, 2 a 4 tareas técnicas, niveles limitados, sin inventar datos ni incluir información personal.
- **Reglas de coherencia:** si el resultado fue "no" o hubo 3 o más errores, la severidad no puede ser "baja"; una satisfacción de 2 o menos se tiene en cuenta para subirla.
- **Salida estructurada:** se pide `responseMimeType: application/json` con un `responseSchema` que exige las seis claves y limita severidad y prioridad a un enumerado.
- **Temperatura 0,2** para respuestas estables.

### Defensa ante respuestas impredecibles

Se combinan tres capas: el esquema pedido a Gemini, la validación campo por campo en `AiService` y el modo simulado como último recurso. La suite de pruebas cubre HTTP 500, respuesta vacía, JSON mal formado, JSON que no es un objeto y error de red, sin llamadas reales (se simula `fetch`).

### Datos que se envían a Gemini

Código y perfil del participante, código y descripción de la tarea, resultado, tiempo, errores, satisfacción, comentario y problema detectado. No se envían nombres de personas ni datos de la sesión completa. La clave se lee de `backend/.env` y nunca llega al navegador.

### Revisión humana

La IA produce un **borrador**. En la interfaz se identifica con la etiqueta "Sugerido por IA" y borde punteado; la persona puede **Aceptar**, **Editar** o **Descartar**. Cada decisión se registra con su fecha en la observación, se resume en el dashboard y aparece en las exportaciones. Solo los hallazgos aceptados o editados se exportan.

## 4. Justificación del servicio de IA (Gemini)

> La guía permite elegir libremente el servicio de IA siempre que se justifique. **El equipo debe confirmar y completar los motivos de su decisión**; lo siguiente se limita a lo que se puede verificar en el código.

Motivos técnicos comprobables en esta implementación:

1. **Salida estructurada nativa:** la API de Gemini admite `responseSchema` y `responseMimeType`, lo que permite exigir JSON con un esquema y convertir el modelo en una API de datos predecible.
2. **Familia "flash":** modelos pensados para baja latencia, adecuados para una acción interactiva ("Analizar con IA").
3. **Configurable y sustituible:** el modelo se elige con `GEMINI_MODEL`, hay dos modelos de respaldo y la llamada está aislada en `GeminiService`; cambiar de proveedor implicaría reemplazar solo ese archivo.
4. **Independencia del proveedor:** el modo simulado mantiene el sistema operativo y demostrable sin clave ni conexión.

No se realizó una comparación formal con otros proveedores; si el equipo la hizo, debe documentarla aquí.

## 5. Frontend (React 19 + TypeScript + Vite)

```text
frontend/src/
  App.tsx                      módulos: Asistente IA · Evaluación SUS · Matrices y rediseño
  features/
    configuracion/             wizard de 3 pasos
    ejecucion/                 lista, formulario, detalle, bloque y editor del análisis
    dashboard/                 métricas, filtros y gráficos de barras (CSS)
    export/                    indicadores, Markdown, vista y descarga de PDF
    evaluacion/                cuestionario SUS y comparación entre la versión inicial y la final
    matrices/                  analizar página, matriz heurística, recorrido cognitivo, accesibilidad, propuesta de interfaz y trazabilidad
  state/                       reducer de la sesión, contexto y persistencia
  services/api.ts              cliente de la API
  lib/                         validación, etiquetas y utilidades de formularios
  types/contrato.ts            tipos del contrato
```

### Flujo de datos

1. Los formularios validan en el cliente y envían acciones (`dispatch`) a un **reducer** puro.
2. El estado resultante se persiste en `localStorage` y alimenta lista, dashboard y exportaciones.
3. "Analizar con IA" llama a `services/api.ts`; las acciones `ANALISIS_INICIO`, `ANALISIS_OK` y `ANALISIS_ERROR` modelan el ciclo reposo → cargando → resultado o error.
4. Las métricas (efectividad, eficiencia, satisfacción) se **calculan** a partir de las observaciones; no se almacenan.
5. La exportación transforma el estado en Markdown (texto) y en un reporte HTML que se convierte a PDF con `html2pdf.js`.

### Decisiones de diseño

- **Estado con `useReducer` y contexto**, sin librería de estado global: el dominio es pequeño y el reducer facilita las pruebas.
- **Gráficos con CSS**, sin librería de gráficos, para no aumentar el tamaño del paquete; los valores siempre se muestran también como texto.
- **SUS y las matrices tienen su propio almacenamiento**, separado de la sesión del asistente, para no mezclar datos de las pruebas con los de la evaluación de otra interfaz.

## 6. Persistencia

No hay base de datos. Todo se guarda en el `localStorage` del navegador:

| Clave | Contenido |
|---|---|
| `usabilidad.sesion.v1` | Proyecto, participantes, tareas, observaciones, análisis y decisiones |
| `usabilidad.sus.v1` | Cuestionarios SUS |
| `usabilidad.comparacion.v1` | Contexto, limitaciones y correcciones validadas de la comparación |
| `usabilidad.matrices.v1` | Sistema evaluado, matriz heurística, recorrido cognitivo, criterios de accesibilidad, pantallas analizadas y una propuesta por pantalla |

Si los datos están dañados o el almacenamiento no está disponible, la aplicación vuelve a su estado inicial sin fallar. **Consecuencia:** borrar los datos del sitio o cambiar de navegador pierde la información, por lo que los resultados de las pruebas con usuarios deben anotarse o exportarse aparte.

## 7. Calidad, seguridad y límites

- **Pruebas:** backend con Jest (unitarias y e2e con `supertest`) y frontend con Vitest y Testing Library (incluye accesibilidad y flujos completos). El script de contrato verifica el servidor real.
- **Accesibilidad:** ver `docs/auditoria-accesibilidad.md`.
- **Seguridad:** el análisis de páginas rechaza redes privadas y solo abre el navegador desde el mismo equipo (ver `PaginaModule`); la clave de Gemini solo existe en el backend; el CORS admite solo `localhost:5173`; no hay autenticación ni límite de peticiones, por lo que **no está pensado para exponerse a internet** sin añadirlos.
- **Fallos de servicios externos:** tiempo límite de 25 s por modelo, modelos de respaldo y respuesta simulada. En el peor caso la espera puede llegar a unos 75 s.
