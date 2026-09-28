# Prototipos Mid-Fi y Hi-Fi

Diseño centrado en el usuario con prototipado evolutivo: Lo-Fi (`docs/wireframes-lofi.md`) → Mid-Fi → Hi-Fi. Los prototipos Mid-Fi y Hi-Fi son capturas de la propia aplicación en dos fidelidades.

## Mid-Fi: estructura, navegación y estados

Escala de grises y tipografía del sistema. Valida la jerarquía, el flujo del wizard y los estados de la IA (reposo, cargando, resuelto) sin depender del color: la sugerencia de la IA se distingue del contenido humano por el borde punteado frente al borde sólido.

![Mid-Fi: configuración](img/midfi-configuracion.png)

![Mid-Fi: observaciones](img/midfi-observaciones.png)

![Mid-Fi: sugerencia de la IA](img/midfi-flujo-ia.png)

## Hi-Fi: sistema visual

Paleta semántica: tonos neutros para la gestión y acentos para diferenciar el origen del contenido.

| Rol | Color | Uso |
|---|---|---|
| Primario | `#2B3A55` | Navegación, botones principales, títulos |
| IA | `#5B3FD6` sobre `#EFEBFF` | Todo lo sugerido por la IA (borde punteado `#8F7AF0`) |
| Humano | `#0E7466` sobre `#E1F3F0` | Todo lo editado o aceptado por el investigador (borde sólido) |
| Severidad alta | `#B3261E` | Chips y alertas críticas |
| Severidad media | `#8A5A00` | Chips de advertencia |
| Severidad baja / éxito | `#1B6E43` | Chips y confirmaciones |
| Fondo | `#F5F6F8` | Lienzo; tarjetas en `#FFFFFF` |

Tipografía: Inter (400, 500, 600, 700). Radio de esquinas: 8 px. Foco visible de 3 px en `#1A56DB`. Contraste de texto AA sobre todos los fondos. Animación de carga desactivada con `prefers-reduced-motion`.

![Hi-Fi: configuración](img/hifi-configuracion.png)

![Hi-Fi: observaciones](img/hifi-observaciones.png)

![Hi-Fi: estado cargando](img/hifi-flujo-cargando.png)

![Hi-Fi: sugerencia de la IA](img/hifi-flujo-ia.png)

![Hi-Fi: contenido editado por el investigador](img/hifi-flujo-editado.png)

## Estados de la IA

| Estado | Qué ve el investigador |
|---|---|
| Capturada | Botón "Analizar con IA" |
| Cargando | Indicador "Generando sugerencia…" (anunciado a lectores de pantalla) |
| Sugerida | Bloque violeta punteado "Sugerido por IA" con origen (Gemini o Simulado); botones Editar y Aceptar |
| Editada / Aceptada | Bloque verde azulado sólido "Editado por ti" o "Aceptado por ti" |
| Error | Mensaje claro y botón "Reintentar" |
