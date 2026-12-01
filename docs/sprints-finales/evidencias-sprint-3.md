# Evidencias del Sprint 3

## Verificación final

| # | Paso | Resultado esperado |
|---|---|---|
| 1 | Pulsa "Siguiente" con todo vacío | ✅ Aparecen mensajes de error rojos y no avanza |
| 2 | Completa proyecto, 1 participante y 1 tarea y llega a "Comenzar ejecución" | ✅ Se abre el módulo de observaciones |
| 3 | Registra una observación con comentario "No encontró el filtro" | ✅ Aparece en la lista con estado "Sin analizar" |
| 4 | Pulsa "Analizar con IA" | ✅ Se ve "Generando sugerencia…" y luego el bloque violeta "Sugerido por IA" |
| 5 | Pulsa "Editar", cambia la historia y "Guardar cambios" | ✅ Bloque verde azulado "Editado por ti" |
| 6 | Analiza otra observación y pulsa "Aceptar" | ✅ Bloque verde azulado "Aceptado por ti" |
| 7 | Apaga el backend y pulsa "Analizar con IA" en otra observación | ✅ Mensaje "No se pudo conectar con el asistente…" y botón "Reintentar" |
| 8 | Recarga la página (F5) | ✅ La sesión sigue ahí (se guarda en el navegador) |
| 9 | Pulsa "Reiniciar sesión" y confirma | ✅ Vuelve el wizard vacío |
| 10 | Reduce la ventana a ~400 px de ancho | ✅ Todo se ve en una columna sin scroll horizontal |

## Comprobaciones de calidad

- `npm run lint`: Sin advertencias ni errores.
- `npm test`: 37 pruebas en verde.
- `npm run build`: Sin errores.
