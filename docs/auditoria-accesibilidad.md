# Auditoría de accesibilidad y diseño adaptativo

Fecha de la revisión: 25/11/2026 · Alcance: frontend completo (asistente IA, dashboard, exportación y módulo SCRUM).
Marco de referencia: pautas WCAG 2.2 nivel AA y los principios perceptible, operable, comprensible y robusto vistos en la unidad de accesibilidad (APE 5).

## Método

1. **Contraste:** cálculo de la relación de contraste (fórmula de WCAG) de los pares de colores definidos en `src/styles/tokens.css`.
2. **Estructura del HTML:** inspección del DOM en el navegador (idioma, regiones, encabezados, etiquetas de campos, botones sin nombre).
3. **Teclado y foco:** revisión del código y pruebas automatizadas (`src/test/accesibilidad.test.tsx`).
4. **Diseño adaptativo:** recorrido de todas las vistas con una ventana de 375 px de ancho midiendo desbordamiento horizontal y tamaño de los objetivos táctiles.

## Resultados

| # | Criterio | Antes | Acción | Después |
|---|---|---|---|---|
| 1 | Contraste de texto (1.4.3, mínimo 4.5:1) | Cumple: todos los pares de texto entre 4.93 y 16.07 | — | Cumple |
| 2 | Contraste de los bordes de campos y botones (1.4.11, mínimo 3:1) | **No cumple: 1.40:1** | Nuevo token `--border-control` (#6b7488) para `input`, `select`, `textarea` y botones | Cumple (≈ 4.6:1) |
| 3 | Idioma, regiones y encabezados (3.1.1, 1.3.1) | Cumple: `lang="es"`, un `h1`, `header`, `nav`, `main` | — | Cumple |
| 4 | Etiquetas de campos (3.3.2) | Cumple: 9 de 9 campos con etiqueta; 0 botones sin nombre | — | Cumple |
| 5 | Saltar bloques repetidos (2.4.1) | **No existía** | Enlace "Saltar al contenido" visible al recibir foco | Cumple |
| 6 | Foco visible (2.4.7) | Cumple: contorno de 3 px (`:focus-visible`) | — | Cumple |
| 7 | Foco en el diálogo de exportación (2.4.3) | **No cumple:** el foco no entraba al diálogo, no quedaba atrapado y no regresaba al cerrar | Foco inicial dentro del diálogo, tabulación circular y retorno del foco al cerrar | Cumple |
| 8 | Pestañas de exportación (patrón ARIA) | Incompleto: faltaban flechas, `aria-controls` y `aria-labelledby` | Flechas izquierda/derecha, Inicio/Fin, orden de tabulación en la pestaña activa y relaciones ARIA | Cumple |
| 9 | Identificación de errores (3.3.1) | Cumple en formularios del asistente; el foco no iba al error | El foco va al primer campo inválido (asistente, backlog y tablero) | Cumple |
| 10 | Mensajes de estado (4.1.3) | Parcial: se anunciaba "Generando…" pero no el resultado | Región `aria-live` que anuncia "Sugerencia de la IA lista para revisar." y "Cambios guardados." | Cumple |
| 11 | Reflujo y desbordamiento a 375 px (1.4.10) | Cumple en las 6 vistas medidas | — | Cumple |
| 12 | Tamaño de objetivos táctiles (2.5.8, mínimo 24 px) | Cumple: ningún botón ni campo por debajo de 24 px | — | Cumple |
| 13 | Movimiento reducido | Cumple: la animación del indicador de carga se desactiva con `prefers-reduced-motion` | — | Cumple |
| 14 | Información solo por color (1.4.1) | Cumple: severidad, resultado y estado siempre incluyen texto o ícono con nombre accesible | — | Cumple |

## Lo que **no** se verificó

- No se probó con un lector de pantalla real (NVDA, JAWS o VoiceOver); los anuncios `aria-live` se comprobaron por código y pruebas, no escuchándolos.
- No se ejecutó una herramienta automática como axe o Lighthouse.
- No se midió el contraste del modo de baja fidelidad (`html.midfi`), que es solo una vista de prototipo.
- La revisión es de un revisor del propio equipo; no sustituye una prueba con personas usuarias con discapacidad.

## Cómo repetir las comprobaciones

```powershell
cd frontend
npm test        # incluye src/test/accesibilidad.test.tsx
npm run lint
npm run build
```
