import type { EstructuraPantallaDto, PropuestaInterfazDto } from './dto/propuesta-interfaz.dto';
import type { CambioPropuesto, PropuestaResultado } from './ai.types';

export const HEURISTICAS: Record<number, { nombre: string; cambio: string }> = {
  1: {
    nombre: 'Visibilidad del estado del sistema',
    cambio: 'Mostrar mensajes de estado visibles (cargando, éxito y error) en cada acción.',
  },
  2: {
    nombre: 'Coincidencia entre el sistema y el mundo real',
    cambio: 'Usar el lenguaje del usuario y evitar términos técnicos.',
  },
  3: {
    nombre: 'Control y libertad del usuario',
    cambio: 'Agregar Cancelar, Volver y recuperación en cada paso.',
  },
  4: {
    nombre: 'Consistencia y estándares',
    cambio: 'Unificar botones, etiquetas y ubicación de las acciones.',
  },
  5: {
    nombre: 'Prevención de errores',
    cambio: 'Indicar el formato esperado y los campos obligatorios antes de enviar.',
  },
  6: {
    nombre: 'Reconocimiento antes que recuerdo',
    cambio: 'Mostrar opciones y ayudas a la vista en vez de obligar a recordarlas.',
  },
  7: {
    nombre: 'Flexibilidad y eficiencia de uso',
    cambio: 'Ofrecer atajos y opciones como recordar la sesión.',
  },
  8: {
    nombre: 'Diseño estético y minimalista',
    cambio: 'Quitar lo que no ayuda a la tarea y destacar la acción principal.',
  },
  9: {
    nombre: 'Ayudar a reconocer y recuperar errores',
    cambio: 'Redactar los errores con la causa y cómo resolverlos.',
  },
  10: {
    nombre: 'Ayuda y documentación',
    cambio: 'Incluir ayuda contextual y un enlace de soporte visible.',
  },
};

export function numeroHeuristica(texto: string): number | null {
  const m = /H\s?(\d{1,2})/i.exec(texto) ?? /^\s*(\d{1,2})\b/.exec(texto);
  const n = m ? Number(m[1]) : NaN;
  return n >= 1 && n <= 10 ? n : null;
}

export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface Rasgos {
  login: boolean;
  estado: boolean;
  error: boolean;
  ayuda: boolean;
  control: boolean;
  flexibilidad: boolean;
}

function detectarRasgos(dto: PropuestaInterfazDto): Rasgos {
  const heur = new Set(dto.hallazgos.map((h) => numeroHeuristica(h.heuristica)).filter((n): n is number => n !== null));
  const textos = [
    ...dto.hallazgos.flatMap((h) => [h.problema, h.pantalla ?? '']),
    ...dto.tareas.flatMap((t) => [t.tarea, t.comentario]),
    ...dto.criterios.map((c) => c.criterio),
    dto.sistema.url ?? '',
  ].join(' ');
  return {
    login: /login|sesi[oó]n|contrase|ingres|acceso|usuario|correo/i.test(textos),
    estado: heur.has(1),
    error: heur.has(9) || heur.has(5),
    ayuda: heur.has(10) || heur.has(2),
    control: heur.has(3),
    flexibilidad: heur.has(7),
  };
}

const ESTILOS = [
  ':root{--p:#1f3a8a;--t:#1b2130;--f:#f4f6fb;--b:#6b7488;--e:#b3261e}',
  '*{box-sizing:border-box}',
  'body{margin:0;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Arial,sans-serif;color:var(--t);background:var(--f)}',
  '.saltar{position:absolute;left:-999px;top:8px;background:#fff;color:var(--p);padding:10px 14px;border-radius:8px}',
  '.saltar:focus{left:8px}',
  'header{background:var(--p);color:#fff;padding:16px 20px;font-weight:700}',
  'nav a{color:#fff;margin-right:16px}',
  'main{max-width:480px;margin:24px auto;padding:0 16px}',
  'main.ancho{max-width:960px}',
  '.tarjeta{background:#fff;border:1px solid #d5dae3;border-radius:14px;padding:24px;box-shadow:0 2px 10px rgba(27,33,48,.08)}',
  'h1{font-size:1.5rem;margin:0 0 8px}h2{font-size:1.1rem;margin:0 0 6px}',
  '.ayuda{color:#4a5468;font-size:.9rem;margin:4px 0 0}',
  '.campo{margin:16px 0}',
  'label{display:block;font-weight:600;margin-bottom:6px}',
  'input[type=email],input[type=password],input[type=text],input[type=search]{width:100%;min-height:44px;padding:10px 12px;border:1px solid var(--b);border-radius:10px;font:inherit}',
  'button,.boton{min-height:44px;padding:10px 18px;border-radius:10px;border:1px solid var(--p);font:inherit;font-weight:600;cursor:pointer}',
  '.primario{background:var(--p);color:#fff}.secundario{background:#fff;color:var(--p)}',
  'a{color:var(--p)}',
  ':focus-visible{outline:3px solid #ffbf47;outline-offset:2px}',
  '.estado{background:#e8f1ff;border-left:4px solid var(--p);padding:10px 12px;border-radius:8px;margin:16px 0}',
  '.error{background:#fdecea;border-left:4px solid var(--e);color:#7a1610;padding:10px 12px;border-radius:8px;margin:16px 0}',
  '.acciones{display:flex;gap:12px;flex-wrap:wrap;align-items:center;margin-top:16px}',
  '.rejilla{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin-top:16px}',
  'nav a[aria-current=page]{text-decoration:underline;font-weight:700}',
  '.tabla{overflow-x:auto;margin-top:16px}table{width:100%;border-collapse:collapse;background:#fff}',
  'th,td{border:1px solid #d5dae3;padding:10px 12px;text-align:left}th{background:#e8edf7}',
  '@media (max-width:480px){main{margin:12px auto}.tarjeta{padding:18px}.primario{width:100%}}',
].join('');

function htmlLogin(nombre: string, r: Rasgos): string {
  return [
    `<style>${ESTILOS}</style>`,
    '<a class="saltar" href="#principal">Saltar al contenido</a>',
    `<header>${nombre}</header>`,
    '<main id="principal">',
    '<section class="tarjeta" aria-labelledby="titulo">',
    '<h1 id="titulo">Iniciar sesión</h1>',
    '<p class="ayuda">Ingresa con el correo y la contraseña de tu cuenta.</p>',
    r.estado
      ? '<p class="estado" role="status">Mientras verificamos tus datos verás aquí el mensaje «Verificando…».</p>'
      : '',
    r.error
      ? '<p class="error" role="alert"><strong>Ejemplo de error claro:</strong> el correo o la contraseña no coinciden. Revisa que no tengas activadas las mayúsculas o usa «¿Olvidaste tu contraseña?».</p>'
      : '',
    '<form novalidate>',
    '<div class="campo"><label for="correo">Correo electrónico</label>',
    '<input id="correo" type="email" autocomplete="username" required aria-describedby="correo-ayuda">',
    '<p id="correo-ayuda" class="ayuda">Ejemplo: nombre@correo.com</p></div>',
    '<div class="campo"><label for="clave">Contraseña</label>',
    '<input id="clave" type="password" autocomplete="current-password" required aria-describedby="clave-ayuda">',
    '<p id="clave-ayuda" class="ayuda">Distingue mayúsculas de minúsculas.</p></div>',
    r.flexibilidad
      ? '<p><label><input type="checkbox"> Recordar mi sesión en este equipo</label></p>'
      : '',
    '<div class="acciones"><button class="boton primario" type="submit">Iniciar sesión</button>',
    r.control ? '<a class="boton secundario" href="#">Cancelar</a>' : '',
    '</div>',
    '<p><a href="#">¿Olvidaste tu contraseña?</a></p>',
    '</form>',
    r.ayuda
      ? '<p class="ayuda"><a href="#ayuda">¿Necesitas ayuda para ingresar?</a> Escríbenos y te respondemos.</p>'
      : '',
    '</section></main>',
  ].join('');
}

const MENU_POR_DEFECTO = ['Inicio', 'Servicios', 'Mi cuenta'];
const sinTildes = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

function htmlMenu(menu: string[], actual: string): string {
  const objetivo = sinTildes(actual);
  const enlaces = menu.map((etiqueta) => {
    const clave = sinTildes(etiqueta);
    const esActual = objetivo !== '' && (objetivo.includes(clave) || clave.includes(objetivo));
    return `<a href="#"${esActual ? ' aria-current="page"' : ''}>${escaparHtml(etiqueta)}</a>`;
  });
  return `<nav aria-label="Principal">${enlaces.join('')}</nav>`;
}

function htmlTabla(columnas: string[]): string {
  const encabezado = columnas.map((c) => `<th scope="col">${escaparHtml(c)}</th>`).join('');
  const fila = `<tr>${columnas.map(() => '<td>[dato]</td>').join('')}</tr>`;
  return `<div class="tabla"><table><caption class="ayuda">Los datos se muestran como ejemplo.</caption><thead><tr>${encabezado}</tr></thead><tbody>${fila}${fila}</tbody></table></div>`;
}

function htmlCampos(campos: string[]): string {
  return [
    '<form class="tarjeta" novalidate>',
    ...campos.map((c, i) => {
      const etiqueta = escaparHtml(c);
      return `<div class="campo"><label for="c${i}">${etiqueta}</label><input id="c${i}" type="text"></div>`;
    }),
    '</form>',
  ].join('');
}

function htmlPanel(nombre: string, r: Rasgos, estructura?: EstructuraPantallaDto, pantalla = ''): string {
  const menu = estructura?.menu?.length ? estructura.menu : MENU_POR_DEFECTO;
  const titulo = escaparHtml(estructura?.encabezados?.[0] ?? 'Panel principal');
  const botones = estructura?.botones?.length ? estructura.botones : ['Acción principal'];
  const tablas = (estructura?.tablas ?? []).filter((t) => t.columnas.length > 0);
  const campos = (estructura?.campos ?? []).filter((c) => c.trim() !== '');
  const contenido = tablas.length === 0 && campos.length === 0;
  return [
    `<style>${ESTILOS}</style>`,
    '<a class="saltar" href="#principal">Saltar al contenido</a>',
    `<header>${nombre}${htmlMenu(menu, pantalla || estructura?.encabezados?.[0] || '')}</header>`,
    '<main id="principal" class="ancho">',
    `<h1>${titulo}</h1>`,
    '<p class="ayuda">Elige lo que necesitas; la acción principal está destacada.</p>',
    r.estado ? '<p class="estado" role="status">Aquí se muestra el estado de la última acción realizada.</p>' : '',
    '<form role="search" class="campo"><label for="buscar">Buscar</label>',
    '<input id="buscar" type="search" aria-describedby="buscar-ayuda">',
    '<p id="buscar-ayuda" class="ayuda">Escribe una palabra clave, por ejemplo el nombre del servicio.</p></form>',
    '<div class="acciones">',
    ...botones.map((b, i) => `<a class="boton ${i === 0 ? 'primario' : 'secundario'}" href="#">${escaparHtml(b)}</a>`),
    r.control ? '<a class="boton secundario" href="#">Volver</a>' : '',
    '</div>',
    ...tablas.map((t) => htmlTabla(t.columnas)),
    campos.length > 0 ? htmlCampos(campos) : '',
    contenido
      ? [
          '<div class="rejilla">',
          '<section class="tarjeta"><h2>Elemento de ejemplo 1</h2><p class="ayuda">Descripción breve y clara.</p></section>',
          '<section class="tarjeta"><h2>Elemento de ejemplo 2</h2><p class="ayuda">Descripción breve y clara.</p></section>',
          '<section class="tarjeta"><h2>Elemento de ejemplo 3</h2><p class="ayuda">Descripción breve y clara.</p></section>',
          '</div>',
        ].join('')
      : '',
    r.ayuda ? '<p class="ayuda"><a href="#">¿Necesitas ayuda?</a> Contáctanos desde cualquier pantalla.</p>' : '',
    '</main>',
  ].join('');
}

const recorta = (t: string, max: number) => (t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t);

/** Propuesta determinista para cuando no hay IA: una pantalla de referencia que aplica los hallazgos recibidos. */
export function sintetizarPropuesta(dto: PropuestaInterfazDto): PropuestaResultado {
  const rasgos = detectarRasgos(dto);
  const nombre = escaparHtml(dto.sistema.nombre.trim());
  const titulo = rasgos.login ? 'Inicio de sesión mejorado' : 'Pantalla principal mejorada';

  const porSeveridad = [...dto.hallazgos].sort((a, b) => b.severidad - a.severidad);
  const cambios: CambioPropuesto[] = [];

  for (const h of porSeveridad) {
    const n = numeroHeuristica(h.heuristica);
    const base = n !== null ? HEURISTICAS[n] : null;
    cambios.push({
      problema: recorta(h.problema.trim(), 160),
      cambio: recorta(h.mejora?.trim() || base?.cambio || 'Revisar la pantalla y simplificar el paso afectado.', 200),
      principio: base ? `Nielsen H${n}: ${base.nombre}` : `Heurística de Nielsen: ${recorta(h.heuristica, 60)}`,
    });
  }
  for (const c of dto.criterios) {
    cambios.push({
      problema: `Accesibilidad (${c.estado === 'no_cumple' ? 'no cumple' : 'cumple parcialmente'}): ${recorta(c.criterio, 100)}`,
      cambio: recorta(c.mejora?.trim() || 'Corregir el criterio según la pauta WCAG correspondiente.', 200),
      principio: 'WCAG 2.2 y principios POUR',
    });
  }
  for (const t of dto.tareas.filter((x) => x.resultado !== 'si')) {
    cambios.push({
      problema: `Tarea ${t.resultado === 'no' ? 'no completada' : 'completada con ayuda'}: ${recorta(t.tarea, 100)}`,
      cambio: 'Simplificar el flujo de la tarea y dejar visible la acción principal.',
      principio: 'Efectividad y eficiencia (ISO 9241-11)',
    });
  }

  const total = dto.hallazgos.length + dto.criterios.length + dto.tareas.filter((t) => t.resultado !== 'si').length;
  const resumen = [
    `Se propone una ${rasgos.login ? 'pantalla de inicio de sesión' : 'pantalla principal'} de referencia para «${dto.sistema.nombre.trim()}» que atiende ${dto.hallazgos.length} ${dto.hallazgos.length === 1 ? 'hallazgo heurístico' : 'hallazgos heurísticos'}, ${dto.criterios.length} ${dto.criterios.length === 1 ? 'criterio de accesibilidad' : 'criterios de accesibilidad'} y ${dto.tareas.filter((t) => t.resultado !== 'si').length} ${dto.tareas.filter((t) => t.resultado !== 'si').length === 1 ? 'tarea con problemas' : 'tareas con problemas'}.`,
    'Es un prototipo estático para validar la dirección del rediseño, no una pantalla definitiva.',
    total === 0 ? 'No había problemas registrados, por lo que se muestra una base accesible.' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return {
    origen: 'mock',
    resumen,
    cambios: cambios.slice(0, 10),
    prototipo: {
      titulo,
      html: rasgos.login
        ? htmlLogin(nombre, rasgos)
        : htmlPanel(nombre, rasgos, dto.estructura, dto.pantalla),
    },
  };
}
