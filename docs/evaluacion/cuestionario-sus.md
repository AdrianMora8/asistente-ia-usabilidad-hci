# Cuestionario SUS (System Usability Scale)

Cuestionario de 10 ítems para medir la **satisfacción global** con un sistema. Se responde justo después de usarlo.
Los resultados se registran en la aplicación, en el módulo **Evaluación SUS**, que calcula el puntaje automáticamente.

## Ítems

Cada persona responde de **1 (totalmente en desacuerdo) a 5 (totalmente de acuerdo)**.

| # | Afirmación |
|---|---|
| 1 | Creo que me gustaría utilizar este sistema con frecuencia. |
| 2 | Encontré el sistema innecesariamente complejo. |
| 3 | Pensé que el sistema era fácil de usar. |
| 4 | Creo que necesitaría el apoyo de un experto para poder utilizar este sistema. |
| 5 | Encontré que las diversas funciones del sistema estaban bien integradas. |
| 6 | Pensé que había demasiada inconsistencia en este sistema. |
| 7 | Imagino que la mayoría de las personas aprenderían a utilizar este sistema muy rápidamente. |
| 8 | Encontré el sistema muy incómodo de utilizar. |
| 9 | Me sentí muy seguro al utilizar el sistema. |
| 10 | Necesité aprender muchas cosas antes de poder utilizar el sistema. |

## Cómo se calcula

1. Ítems **impares** (1, 3, 5, 7, 9): el aporte es `valor − 1`.
2. Ítems **pares** (2, 4, 6, 8, 10): el aporte es `5 − valor`.
3. Se suman los 10 aportes (de 0 a 40) y se multiplica por **2,5**. El resultado va de 0 a 100.

Ejemplo: respuestas `4, 2, 4, 1, 3, 2, 5, 2, 4, 1` → impares 15 + pares 17 = 32 → 32 × 2,5 = **80**.

El puntaje **no es un porcentaje**. Se interpreta contra un promedio de referencia de **68** puntos:

| Puntaje | Lectura que muestra la aplicación |
|---|---|
| 80,3 o más | Excelente |
| 68 a 80,2 | Buena (sobre el promedio) |
| 51 a 67,9 | Regular (bajo el promedio) |
| Menos de 51 | Deficiente |

Estos cortes son una guía común en la literatura sobre SUS; con muestras tan pequeñas sirven solo como orientación.

## Cómo aplicarlo

1. Haz que la persona termine el guion de tareas (`protocolo-pruebas.md`) antes de contestar.
2. En la aplicación abre **Evaluación SUS**, escribe el código del participante, elige la **versión evaluada** (inicial o final) y marca las 10 respuestas.
3. Pulsa **Guardar cuestionario**. La aplicación muestra el puntaje individual, el promedio de cada versión y la diferencia entre ambas.
4. Repite con cada participante. Con menos de 3 personas por versión, el promedio es solo orientativo.

## Importante

- Los cuestionarios se guardan en el navegador de esa computadora. Para no perderlos, **anota o captura los resultados** después de cada sesión y aplica todo en el mismo equipo.
- No se incluyen datos de ejemplo: los resultados deben provenir de personas reales.

Referencia: Brooke, J. (1996). *SUS: a "quick and dirty" usability scale.*
