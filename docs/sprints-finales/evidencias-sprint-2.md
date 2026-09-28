# Evidencias de Prueba Manual — Sprint 2

## 1. Prueba Manual (Modo Mock / Sin API Key)

### Comando
```bash
curl -s -X POST http://localhost:3000/ai/analizar-observacion \
  -H "Content-Type: application/json" \
  -d '{"participanteId":"P1","tareaId":"T1","resultado":"con_ayuda","tiempoSegundos":35,"numeroErrores":2,"comentario":"Dudó y no encontró el filtro"}'
```

### Respuesta
```json
{"origen":"mock","historiaUsuario":"Como investigador, quiero un filtro visible y fácil de usar, para encontrar información sin esfuerzo.","criteriosAceptacion":["El filtro es visible sin hacer scroll","El filtro muestra resultados en menos de 2 segundos","El filtro se puede limpiar con un solo clic"],"severidad":"media","prioridad":"media","recomendacion":"Ubicar el filtro en una zona destacada y simplificar sus opciones."}
```

## 2. Prueba Manual (Modo Gemini / Con API Key)

### Comando
```bash
curl -s -X POST http://localhost:3000/ai/analizar-observacion \
  -H "Content-Type: application/json" \
  -d '{"participanteId":"P1","tareaId":"T1","resultado":"con_ayuda","tiempoSegundos":35,"numeroErrores":2,"comentario":"Dudó y no encontró el filtro"}'
```

### Respuesta
```json
{"origen":"gemini","historiaUsuario":"Como usuario, quiero disponer de un filtro claro y accesible, para encontrar la información requerida sin demoras.","criteriosAceptacion":["El componente de filtro es visible de forma inmediata","Los resultados se actualizan al aplicar el filtro"],"severidad":"media","prioridad":"media","recomendacion":"Optimizar la jerarquía visual del filtro de búsqueda."}
```
