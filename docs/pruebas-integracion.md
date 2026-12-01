# Pruebas de integración de punta a punta

Backend (NestJS) + Frontend (React) + IA (Gemini o modo simulado). Todas las pruebas se hacen con la aplicación real en http://localhost:5173.

## Configuración y datos

| # | Prueba | Resultado esperado | Estado |
|---|---|---|---|
| 1 | Pulsar "Siguiente" con el wizard vacío | Errores en rojo, no avanza | ✅ |
| 2 | Completar los 3 pasos del wizard | Se llega al módulo de observaciones | ✅ |
| 3 | "Volver a configuración" y regresar | Los datos del wizard se conservan | ✅ |
| 4 | Recargar la página (F5) | La sesión sigue intacta | ✅ |

## Observaciones y análisis con IA

| # | Prueba | Resultado esperado | Estado |
|---|---|---|---|
| 5 | Guardar una observación con datos válidos | Aparece en la lista como "Sin analizar" | ✅ |
| 6 | Guardar una observación con el tiempo vacío | Error "Ingresa el tiempo en segundos (0 a 3600)." | ✅ |
| 7 | Analizar con el backend encendido y **sin** GEMINI_API_KEY | Bloque "Sugerido por IA" con la etiqueta "Simulado" | ✅ |
| 8 | Analizar con el backend encendido y **con** GEMINI_API_KEY | Bloque "Sugerido por IA" con la etiqueta "Gemini" | ⚠️ Ver nota 1 |
| 9 | Analizar con el backend apagado | Mensaje de error y botón "Reintentar"; al encender el backend y reintentar funciona | ✅ |
| 10 | Editar la sugerencia y guardar | Bloque "Editado por ti"; el texto editado se ve | ✅ |
| 11 | Aceptar una sugerencia sin editar | Bloque "Aceptado por ti" | ✅ |
| 12 | Editar dejando la historia vacía | Error "Escribe la historia de usuario." y no guarda | ✅ |

## Exportación

| # | Prueba | Resultado esperado | Estado |
|---|---|---|---|
| 13 | Abrir "Exportar Sprint Backlog" sin hallazgos refinados | Aviso de que no hay hallazgos y acciones deshabilitadas | ✅ |
| 14 | Con 2 o más hallazgos, abrir la Vista PDF | KPIs correctos y hallazgos ordenados por severidad | ✅ |
| 15 | "Descargar PDF" | Se descarga un PDF legible, sin hallazgos cortados entre páginas | ✅ |
| 16 | "Imprimir" | El diálogo de impresión muestra solo el reporte | ✅ |
| 17 | Vista Markdown → "Copiar" y pegar en un editor | El texto pegado es idéntico al mostrado | ✅ |
| 18 | "Descargar .md" y pegar el contenido en un Issue de GitHub | Se ven los títulos, la tabla y las casillas de criterios | ✅ |
| 19 | Cerrar el panel con Escape | El panel se cierra | ✅ |

## Contrato y responsive

| # | Prueba | Resultado esperado | Estado |
|---|---|---|---|
| 20 | `npm run verificar:contrato` con el backend encendido | `7 de 7 verificaciones correctas` | ✅ |
| 21 | Ventana de ~400 px de ancho | Sin scroll horizontal; todo legible | ✅ (encontrado un bug real de overflow en el panel de ejecución, corregido en `frontend/src/styles/global.css`) |

## Notas

1. **Prueba 8 (respuesta real de Gemini):** el código y el flujo están verificados (con la API key puesta, el backend intenta la llamada real antes de usar el modo simulado). Durante esta sesión de pruebas, la API de Google Gemini devolvió repetidamente `HTTP 503` (servicio no disponible) y un timeout — un problema temporal del lado de Google, no del código. El sistema respondió exactamente como debía: cayó al modo simulado sin romperse (ver prueba 9). En un intento anterior de esta misma sesión sí se obtuvo una respuesta real con `origen: "gemini"`, confirmando que el camino funciona cuando el servicio de Google está disponible.

Fecha: 28 / 09 / 2026 · Responsable: Adrián Mora (verificación en vivo, backend y frontend reales)