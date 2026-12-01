// Ejemplo precargado: la pantalla de inicio de sesión del sistema del taller AutoSolución.
// Los hallazgos y las medidas son los que registró el equipo del repositorio de referencia
// (juANO2202/usability-test-dashboard-2) al revisar esa pantalla; no incluyen credenciales ni resultados de
// pruebas con personas. Sirve para ver el flujo completo (matrices, trazabilidad y propuesta) sin analizar nada.
import type { CriterioAuto } from '../../types/pagina'
import type { NivelSeveridad } from './datos'
import { estadoInicialMatrices } from './estado'
import type { EstadoMatrices, HallazgoHeuristico, RevisionCriterio } from './estado'

export const URL_AUTOSOLUCION = 'https://autosolucion-mecanica-a8194d62bbbf.herokuapp.com/login'
const PANTALLA = '/login'

function hallazgo(
  n: number,
  heuristica: number,
  severidad: NivelSeveridad,
  problema: string,
  evidencia: string,
  mejora: string,
): HallazgoHeuristico {
  return { id: `ejemplo-autosolucion-${n}`, heuristica, pantalla: PANTALLA, severidad, problema, evidencia, mejora }
}

const HALLAZGOS: HallazgoHeuristico[] = [
  hallazgo(
    1,
    3,
    3,
    'No existe recuperación de contraseña ni ningún enlace: la pantalla no ofrece «¿Olvidaste tu contraseña?» ni otra salida.',
    'Inspección del DOM: 0 elementos <a> en /login.',
    'Agregar el enlace «¿Olvidaste tu contraseña?» bajo el campo de contraseña.',
  ),
  hallazgo(
    2,
    10,
    2,
    'Sin ayuda para quien no tiene cuenta: no se indica cómo obtener una cuenta ni a quién contactar.',
    'Captura de /login: solo formulario y botón «Instalar aplicación».',
    'Añadir un texto «¿No tienes cuenta? Solicítala en el taller» con un contacto.',
  ),
  hallazgo(
    3,
    8,
    2,
    'El botón «Instalar aplicación» compite con la acción principal: ambos usan el mismo azul sólido.',
    'Estilos calculados: fondo rgb(23,90,145) en los dos botones.',
    'Pasar «Instalar aplicación» a botón secundario (contorno) y separarlo del formulario.',
  ),
  hallazgo(
    4,
    4,
    2,
    'Placeholders con contraste insuficiente: 3,76:1, menor al mínimo de 4,5:1 de WCAG 1.4.3.',
    'Contraste calculado del placeholder sobre blanco: 3,76:1.',
    'Oscurecer el color del placeholder a un contraste mínimo de 4,5:1.',
  ),
  hallazgo(
    5,
    7,
    1,
    'No hay opción de mantener la sesión iniciada para usuarios frecuentes del taller.',
    'Captura de /login: sin casilla ni opción equivalente.',
    'Agregar la casilla «Mantener sesión iniciada» con una sesión de duración limitada.',
  ),
]

const C = (
  codigo: string,
  nombre: string,
  nivel: 'A' | 'AA',
  estado: CriterioAuto['estado'],
  nota: string,
  mejora?: string,
): CriterioAuto => ({ codigo, nombre, nivel, estado, nota, mejora })

const CRITERIOS_LOGIN: CriterioAuto[] = [
  C('1.1.1', 'Contenido no textual', 'A', 'cumple', 'El logo tiene texto alternativo.'),
  C('1.3.1', 'Información y relaciones', 'A', 'cumple', 'Cada campo tiene su etiqueta visible asociada.'),
  C(
    '1.4.3',
    'Contraste mínimo',
    'AA',
    'no_cumple',
    'Placeholders 3,76:1 (mínimo 4,5:1). Texto de botones 7,22:1 y etiquetas correctos.',
    'Oscurecer el color del placeholder a un contraste mínimo de 4,5:1.',
  ),
  C('1.4.10', 'Reflujo', 'AA', 'cumple', 'Meta viewport responsive; la tarjeta se adapta al ancho.'),
  C('2.5.8', 'Tamaño del objetivo (mínimo)', 'AA', 'cumple', 'El botón más pequeño mide 38 × 38 px (mínimo 24 px).'),
  C('3.1.1', 'Idioma de la página', 'A', 'cumple', 'html lang="es".'),
  C(
    '3.3.1',
    'Identificación de errores',
    'A',
    'cumple',
    'Con el formulario vacío muestra un mensaje junto a cada campo.',
  ),
  C('4.1.3', 'Mensajes de estado', 'AA', 'cumple', 'Existe una región aria-live="polite".'),
]

const revision = (estado: RevisionCriterio['estado'], evidencia: string, mejora = ''): RevisionCriterio => ({
  estado,
  evidencia,
  mejora,
})

/** Estado de las matrices con el ejemplo de AutoSolución ya cargado (la propuesta se genera después). */
export function crearEjemploAutoSolucion(fecha: string): EstadoMatrices {
  return {
    ...estadoInicialMatrices(),
    ejemplo: true,
    sistema: { nombre: 'AutoSolución — Inicio de sesión', url: URL_AUTOSOLUCION },
    heuristica: HALLAZGOS,
    accesibilidad: {
      'p-1': revision('cumple', 'El logo tiene texto alternativo.'),
      'p-3': revision(
        'no_cumple',
        'Placeholders 3,76:1 (mínimo 4,5:1). Texto de botones 7,22:1 y etiquetas correctos.',
        'Oscurecer el color del placeholder a un contraste mínimo de 4,5:1.',
      ),
      'p-4': revision('cumple', 'Meta viewport responsive; la tarjeta se adapta al ancho.'),
      'o-6': revision('cumple', 'El botón más pequeño mide 38 × 38 px (mínimo 24 px).'),
      'c-1': revision('cumple', 'html lang="es".'),
      'c-3': revision('cumple', 'Con el formulario vacío muestra un mensaje junto a cada campo.'),
      'c-4': revision('cumple', 'Etiquetas visibles asociadas a cada campo.'),
      'r-2': revision('cumple', 'Existe una región aria-live="polite".'),
    },
    pantallas: [
      {
        nombre: PANTALLA,
        url: URL_AUTOSOLUCION,
        tipoPagina: 'login',
        medido: true,
        analizadaEn: fecha,
        criterios: CRITERIOS_LOGIN,
        instantanea: {
          url: URL_AUTOSOLUCION,
          tipoPagina: 'login',
          titulo: 'Iniciar sesión',
          encabezados: ['Iniciar sesión'],
          campos: [
            { tipo: 'email', nombre: 'correo', etiqueta: 'Correo electrónico' },
            { tipo: 'password', nombre: 'clave', etiqueta: 'Contraseña' },
          ],
          botones: ['Iniciar sesión', 'Instalar aplicación'],
          enlaces: [],
          menu: [],
          tablas: [],
        },
      },
    ],
  }
}

/** Tareas del plan de la prueba con personas sobre esta pantalla. */
export const TAREAS_AUTOSOLUCION = [
  { descripcion: 'Iniciar sesión con credenciales válidas', criterioExito: 'Accede al panel sin errores ni ayuda en menos de 30 s.' },
  { descripcion: 'Recuperar el acceso tras olvidar la contraseña', criterioExito: 'Encuentra la opción de recuperación en menos de 20 s.' },
  { descripcion: 'Solicitar una cuenta nueva o ayuda', criterioExito: 'Identifica a quién o dónde pedir acceso en menos de 30 s.' },
  { descripcion: 'Instalar la aplicación en el equipo', criterioExito: 'Abre el diálogo de instalación sin iniciar sesión por error en menos de 20 s.' },
]
