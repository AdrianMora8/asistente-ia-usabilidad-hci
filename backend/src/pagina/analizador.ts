// Analizador estático de páginas: revisa lo que SÍ se puede comprobar leyendo el HTML (etiquetas, texto
// alternativo, idioma, título, viewport, encabezados, nombres accesibles, autocomplete, recuperación de
// contraseña, regiones de estado y puntos de referencia). Lo que no puede medir (contraste real, foco por
// teclado, mensajes tras enviar) queda «sin verificar» para completarlo a mano. Nunca inventa hallazgos:
// cada uno cita su evidencia.
import type {
  CriterioAuto,
  Esfuerzo,
  HallazgoAuto,
  InstantaneaPantalla,
  MedidasNavegador,
  PrincipioGestaltAuto,
  ResultadoAnalisis,
  TareaSugerida,
  TipoPagina,
} from './pagina.types';

interface Elemento {
  tag: string;
  close: boolean;
  attrs: Record<string, string>;
  start: number;
  end: number;
}

interface Interior {
  text: string;
  alt: string;
  start?: number;
  end?: number;
}

const VACIOS = new Set(['img', 'input', 'br', 'hr', 'meta', 'link']);

function atributosDe(texto: string): Record<string, string> {
  const atributos: Record<string, string> = {};
  for (const m of texto.matchAll(
    /([^\s=/"'<>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g,
  )) {
    atributos[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return atributos;
}

function decodificar(texto: string): string {
  return texto
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export interface PaginaLeida {
  elementos: Elemento[];
  abiertos: Elemento[];
  interior: (el: Elemento) => Interior;
  scripts: number;
  textoVisible: string;
  todos: (tag: string) => Elemento[];
}

export function leerHtml(fuente: string): PaginaLeida {
  const scripts = (fuente.match(/<script\b/gi) || []).length;
  const html = fuente
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi, '');
  const elementos: Elemento[] = [];
  for (const m of html.matchAll(
    /<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g,
  )) {
    elementos.push({
      tag: m[2].toLowerCase(),
      close: m[1] === '/',
      attrs: m[1] ? {} : atributosDe(m[3]),
      start: m.index,
      end: m.index + m[0].length,
    });
  }
  const abiertos = elementos.filter((e) => !e.close);
  const interior = (el: Elemento): Interior => {
    if (VACIOS.has(el.tag)) return { text: '', alt: '' };
    const cierre = elementos.find(
      (c) => c.close && c.tag === el.tag && c.start >= el.end,
    );
    const fin = cierre ? cierre.start : el.end;
    const trozo = html.slice(el.end, fin);
    const alt = [
      ...trozo.matchAll(/<img\b[^>]*\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/gi),
    ]
      .map((x) => x[1] ?? x[2])
      .join(' ');
    return {
      text: decodificar(trozo.replace(/<[^>]*>/g, ' ')),
      alt: decodificar(alt),
      start: el.end,
      end: fin,
    };
  };
  const cuerpo = (html.match(/<body\b[\s\S]*<\/body>/i) || [html])[0];
  const textoVisible = decodificar(cuerpo.replace(/<[^>]*>/g, ' '));
  return {
    elementos,
    abiertos,
    interior,
    scripts,
    textoVisible,
    todos: (tag) => abiertos.filter((e) => e.tag === tag),
  };
}

// ---------- Reglas ----------

const CRITERIOS_WCAG: [string, string, 'A' | 'AA'][] = [
  ['1.1.1', 'Contenido no textual', 'A'],
  ['1.3.1', 'Información y relaciones', 'A'],
  ['1.4.3', 'Contraste mínimo', 'AA'],
  ['1.4.4', 'Cambio de tamaño del texto', 'AA'],
  ['1.4.10', 'Reflujo', 'AA'],
  ['2.1.1', 'Teclado', 'A'],
  ['2.4.1', 'Evitar bloques', 'A'],
  ['2.4.2', 'Página titulada', 'A'],
  ['2.4.3', 'Orden del foco', 'A'],
  ['2.4.6', 'Encabezados y etiquetas', 'AA'],
  ['2.5.8', 'Tamaño del objetivo (mínimo)', 'AA'],
  ['3.1.1', 'Idioma de la página', 'A'],
  ['3.3.1', 'Identificación de errores', 'A'],
  ['3.3.2', 'Etiquetas o instrucciones', 'A'],
  ['3.3.8', 'Autenticación accesible', 'AA'],
  ['4.1.2', 'Nombre, función, valor', 'A'],
  ['4.1.3', 'Mensajes de estado', 'AA'],
];

const GESTALT = [
  'Proximidad',
  'Similitud',
  'Figura–fondo',
  'Continuidad / alineación',
  'Jerarquía visual',
];

interface Regla {
  heuristica: number;
  severidad: number;
  wcag?: string;
  esfuerzo: Esfuerzo;
  titulo: string;
  mejora: string;
}

const REGLAS: Record<string, Regla> = {
  'sin-etiquetas': {
    heuristica: 6,
    severidad: 3,
    wcag: '1.3.1',
    esfuerzo: 'Bajo',
    titulo: 'Campos de formulario sin etiqueta asociada',
    mejora:
      'Asociar un <label for> visible a cada campo (no usar solo el placeholder).',
  },
  'imagenes-sin-alt': {
    heuristica: 4,
    severidad: 3,
    wcag: '1.1.1',
    esfuerzo: 'Bajo',
    titulo: 'Imágenes sin texto alternativo',
    mejora:
      'Agregar alt descriptivo a cada imagen informativa y alt="" a las decorativas.',
  },
  'sin-lang': {
    heuristica: 4,
    severidad: 2,
    wcag: '3.1.1',
    esfuerzo: 'Bajo',
    titulo: 'Idioma de la página no declarado',
    mejora: 'Declarar <html lang="es"> para lectores de pantalla.',
  },
  'sin-titulo': {
    heuristica: 1,
    severidad: 2,
    wcag: '2.4.2',
    esfuerzo: 'Bajo',
    titulo: 'La página no tiene un título descriptivo',
    mejora: 'Añadir un <title> único que describa la pantalla.',
  },
  'sin-viewport': {
    heuristica: 4,
    severidad: 2,
    wcag: '1.4.10',
    esfuerzo: 'Bajo',
    titulo: 'Falta la meta viewport para móviles',
    mejora:
      'Incluir <meta name="viewport" content="width=device-width, initial-scale=1">.',
  },
  'zoom-bloqueado': {
    heuristica: 3,
    severidad: 3,
    wcag: '1.4.4',
    esfuerzo: 'Bajo',
    titulo: 'La página bloquea el zoom',
    mejora:
      'Quitar user-scalable=no y maximum-scale para permitir ampliar el texto.',
  },
  'controles-sin-nombre': {
    heuristica: 6,
    severidad: 3,
    wcag: '4.1.2',
    esfuerzo: 'Bajo',
    titulo: 'Botones o enlaces sin nombre accesible',
    mejora: 'Dar texto visible o aria-label a cada botón y enlace.',
  },
  'sin-h1': {
    heuristica: 8,
    severidad: 2,
    wcag: '2.4.6',
    esfuerzo: 'Bajo',
    titulo: 'Jerarquía de encabezados incorrecta',
    mejora:
      'Agregar un <h1> con el propósito de la pantalla y no saltar niveles.',
  },
  'sin-main': {
    heuristica: 7,
    severidad: 1,
    wcag: '2.4.1',
    esfuerzo: 'Bajo',
    titulo: 'Sin región principal ni enlace para saltar al contenido',
    mejora:
      'Envolver el contenido en <main> y ofrecer un enlace «Saltar al contenido».',
  },
  'sin-autocomplete': {
    heuristica: 7,
    severidad: 2,
    wcag: '3.3.8',
    esfuerzo: 'Bajo',
    titulo: 'Campos de acceso sin autocomplete',
    mejora:
      'Agregar autocomplete="username" y "current-password" (u otros tokens) a los campos.',
  },
  'sin-estado': {
    heuristica: 1,
    severidad: 2,
    wcag: '4.1.3',
    esfuerzo: 'Medio',
    titulo: 'Sin región de mensajes de estado',
    mejora:
      'Incluir una región role="status" o aria-live="polite" para mensajes de carga y resultado.',
  },
  'foco-positivo': {
    heuristica: 4,
    severidad: 2,
    wcag: '2.4.3',
    esfuerzo: 'Bajo',
    titulo: 'tabindex positivo altera el orden del foco',
    mejora: 'Eliminar tabindex positivos y respetar el orden natural del DOM.',
  },
  'sin-recuperacion': {
    heuristica: 3,
    severidad: 3,
    esfuerzo: 'Bajo',
    titulo: 'No existe recuperación de contraseña',
    mejora:
      'Agregar el enlace «¿Olvidaste tu contraseña?» junto al campo de contraseña.',
  },
  'sin-ayuda-cuenta': {
    heuristica: 10,
    severidad: 2,
    esfuerzo: 'Bajo',
    titulo: 'Sin ayuda para quien no tiene cuenta',
    mejora: 'Añadir texto «¿No tienes cuenta? Solicítala…» con un contacto.',
  },
  'sin-recordar': {
    heuristica: 7,
    severidad: 1,
    esfuerzo: 'Medio',
    titulo: 'No hay opción de mantener la sesión iniciada',
    mejora: 'Ofrecer «Mantener sesión iniciada» con una duración limitada.',
  },
  'sin-ayuda': {
    heuristica: 10,
    severidad: 1,
    esfuerzo: 'Medio',
    titulo: 'Formulario sin ayuda ni ejemplos de formato',
    mejora:
      'Incluir ayuda breve junto a los campos complejos o un enlace a ayuda.',
  },
  'contraste-bajo': {
    heuristica: 4,
    severidad: 2,
    wcag: '1.4.3',
    esfuerzo: 'Bajo',
    titulo: 'Texto con contraste insuficiente',
    mejora:
      'Oscurecer el texto (o aclarar el fondo) hasta un contraste mínimo de 4,5:1 (3:1 en texto grande).',
  },
  'objetivo-pequeno': {
    heuristica: 7,
    severidad: 2,
    wcag: '2.5.8',
    esfuerzo: 'Bajo',
    titulo: 'Controles demasiado pequeños',
    mejora: 'Ampliar los controles a al menos 24 × 24 px o separarlos más.',
  },
};

const PENDIENTE_A_MANO: Record<string, string> = {
  '1.4.3':
    'Medir con la página renderizada (usa «Renderizar con navegador» o una extensión de contraste).',
  '2.5.8': 'Medir el tamaño de los controles en la página renderizada.',
  '2.1.1': 'Probar el recorrido completo con Tab, Shift+Tab y Enter.',
  '3.3.1': 'Enviar el formulario vacío y revisar los mensajes.',
  '3.3.2': 'Revisar instrucciones y formato esperado.',
};

function tieneNombre(p: PaginaLeida, el: Elemento): boolean {
  const a = el.attrs;
  if (a['aria-label']?.trim() || a['aria-labelledby'] || a.title?.trim())
    return true;
  if (
    a.id &&
    p
      .todos('label')
      .some(
        (l) =>
          l.attrs.for === a.id && (p.interior(l).text || p.interior(l).alt),
      )
  )
    return true;
  return p.todos('label').some((l) => {
    const i = p.interior(l);
    return (
      i.start != null &&
      el.start >= i.start &&
      el.end <= (i.end ?? 0) &&
      (i.text || i.alt)
    );
  });
}

const sinCaracteres = (texto: string, maximo: number) => texto.slice(0, maximo);
const coma = (n: number) => String(n).replace('.', ',');

export function analizarHtml(
  fuente: string,
  opciones: { url?: string | null; medidas?: MedidasNavegador | null } = {},
): ResultadoAnalisis {
  const { url = null, medidas = null } = opciones;
  const p = leerHtml(fuente);
  const raiz = p.abiertos.find((e) => e.tag === 'html');
  const tagTitulo = p.abiertos.find((e) => e.tag === 'title');
  const titulo = tagTitulo ? decodificar(p.interior(tagTitulo).text) : '';
  const formularios = p.todos('form');
  const campos = p
    .todos('input')
    .filter(
      (e) =>
        !['hidden', 'submit', 'button', 'image', 'reset'].includes(
          (e.attrs.type || 'text').toLowerCase(),
        ),
    )
    .concat(p.todos('select'), p.todos('textarea'));
  const hayClave = campos.some(
    (e) => (e.attrs.type || '').toLowerCase() === 'password',
  );
  const tipoPagina: TipoPagina = hayClave
    ? 'login'
    : campos.length >= 3
      ? 'formulario'
      : 'generica';
  const botones = p.todos('button').map((el) => ({ el, ...p.interior(el) }));
  const enlaces = p.todos('a').map((el) => ({ el, ...p.interior(el) }));
  const encabezados = p.abiertos
    .filter((e) => /^h[1-6]$/.test(e.tag))
    .map((e) => ({ nivel: Number(e.tag[1]), texto: p.interior(e).text }));
  const viewport =
    p.abiertos.find(
      (e) =>
        e.tag === 'meta' && (e.attrs.name || '').toLowerCase() === 'viewport',
    )?.attrs.content || '';
  const esSpa =
    p.scripts > 0 &&
    p.textoVisible.length < 150 &&
    !formularios.length &&
    !campos.length;

  const hallazgosPorClave: Record<
    string,
    { descripcion: string; evidencia: string }
  > = {};
  const cumple: Record<string, string> = {};
  const falla = (clave: string, descripcion: string, evidencia: string) => {
    hallazgosPorClave[clave] = { descripcion, evidencia };
  };

  const sinEtiqueta = campos.filter((e) => !tieneNombre(p, e));
  if (sinEtiqueta.length) {
    falla(
      'sin-etiquetas',
      `${sinEtiqueta.length} de ${campos.length} campos no tienen etiqueta asociada (label, aria-label o aria-labelledby).`,
      `Campos sin nombre: ${sinEtiqueta
        .slice(0, 3)
        .map(
          (e) => e.attrs.placeholder || e.attrs.name || e.attrs.type || e.tag,
        )
        .join(', ')}.`,
    );
  } else if (campos.length)
    cumple['1.3.1'] = `Los ${campos.length} campos tienen etiqueta asociada.`;

  const imagenes = p.todos('img');
  const sinAlt = imagenes.filter((e) => e.attrs.alt === undefined);
  if (sinAlt.length) {
    falla(
      'imagenes-sin-alt',
      `${sinAlt.length} de ${imagenes.length} imágenes no tienen atributo alt.`,
      `Ejemplo: ${sinCaracteres(sinAlt[0].attrs.src || '', 80) || 'imagen sin src'}.`,
    );
  } else
    cumple['1.1.1'] = imagenes.length
      ? `Las ${imagenes.length} imágenes tienen alt.`
      : 'No hay imágenes en el HTML analizado.';

  if (!raiz?.attrs.lang)
    falla(
      'sin-lang',
      'El elemento <html> no declara el idioma.',
      'Sin atributo lang.',
    );
  else cumple['3.1.1'] = `html lang="${raiz.attrs.lang}".`;

  if (!titulo || titulo.length < 3) {
    falla(
      'sin-titulo',
      'La página no tiene un título descriptivo.',
      titulo ? `Título: «${titulo}».` : 'Sin elemento <title>.',
    );
  } else cumple['2.4.2'] = `Título: «${sinCaracteres(titulo, 60)}».`;

  if (!viewport)
    falla(
      'sin-viewport',
      'No hay meta viewport: en móviles la página no se adapta al ancho.',
      'Sin <meta name="viewport">.',
    );
  else cumple['1.4.10'] = `Meta viewport: ${viewport}.`;
  if (
    /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/i.test(viewport)
  ) {
    falla(
      'zoom-bloqueado',
      'La página impide ampliar el texto con el zoom.',
      `viewport: ${viewport}.`,
    );
  } else if (viewport) cumple['1.4.4'] = 'El viewport permite ampliar.';

  const sinNombre = [...botones, ...enlaces].filter(
    (x) =>
      !(
        x.text ||
        x.alt ||
        x.el.attrs['aria-label']?.trim() ||
        x.el.attrs['aria-labelledby'] ||
        x.el.attrs.title?.trim()
      ),
  );
  const anclasSinDestino = enlaces.filter(
    (x) => x.el.attrs.href === undefined,
  ).length; // no cuentan como enlaces
  const controlesSinNombre = sinNombre.filter(
    (x) => !(x.el.tag === 'a' && x.el.attrs.href === undefined),
  );
  if (controlesSinNombre.length) {
    const ej = controlesSinNombre[0].el;
    falla(
      'controles-sin-nombre',
      `${controlesSinNombre.length} botones o enlaces no tienen nombre accesible (solo ícono, sin texto ni aria-label).`,
      `Ejemplo: <${ej.tag}${ej.attrs.class ? ` class="${sinCaracteres(ej.attrs.class, 40)}"` : ''}>.`,
    );
  } else if (botones.length + enlaces.length - anclasSinDestino)
    cumple['4.1.2'] = 'Todos los botones y enlaces tienen nombre accesible.';

  if (!encabezados.some((h) => h.nivel === 1)) {
    falla(
      'sin-h1',
      'La página no tiene un encabezado principal <h1>.',
      encabezados.length
        ? `Encabezados: ${encabezados.map((h) => 'h' + h.nivel).join(', ')}.`
        : 'Sin encabezados.',
    );
  } else if (
    encabezados.some((h, i) => i && h.nivel - encabezados[i - 1].nivel > 1)
  ) {
    falla(
      'sin-h1',
      'La jerarquía de encabezados salta niveles.',
      `Orden: ${encabezados.map((h) => 'h' + h.nivel).join(', ')}.`,
    );
  } else cumple['2.4.6'] = 'Hay <h1> y no se saltan niveles.';

  const hayMain = p.abiertos.some(
    (e) => e.tag === 'main' || e.attrs.role === 'main',
  );
  const haySalto = enlaces.some(
    (l) =>
      /^#/.test(l.el.attrs.href || '') && /saltar|skip|contenido/i.test(l.text),
  );
  if (!hayMain && !haySalto)
    falla(
      'sin-main',
      'No hay región <main> ni enlace para saltar al contenido.',
      'Sin <main> ni «Saltar al contenido».',
    );
  else
    cumple['2.4.1'] = hayMain
      ? 'Existe una región <main>.'
      : 'Hay enlace para saltar al contenido.';

  const hayEstado = p.abiertos.some(
    (e) => e.attrs['aria-live'] || ['status', 'alert'].includes(e.attrs.role),
  );
  if (campos.length && !hayEstado) {
    falla(
      'sin-estado',
      'Hay un formulario pero ninguna región aria-live/status que anuncie carga o resultado.',
      'Sin role="status", role="alert" ni aria-live.',
    );
  } else if (hayEstado)
    cumple['4.1.3'] = 'Existe una región aria-live/status/alert.';

  const tabPositivo = p.abiertos.filter((e) => Number(e.attrs.tabindex) > 0);
  if (tabPositivo.length) {
    falla(
      'foco-positivo',
      `${tabPositivo.length} elementos usan tabindex positivo y alteran el orden natural del foco.`,
      `Ejemplo: tabindex="${tabPositivo[0].attrs.tabindex}" en <${tabPositivo[0].tag}>.`,
    );
  } else cumple['2.4.3'] = 'No hay tabindex positivos.';

  if (hayClave) {
    const usuario = campos.filter(
      (e) =>
        ['email', 'text'].includes((e.attrs.type || 'text').toLowerCase()) &&
        !/search|buscar/i.test(e.attrs.name || ''),
    );
    const faltan = [
      ...usuario.slice(0, 1),
      ...campos.filter(
        (e) => (e.attrs.type || '').toLowerCase() === 'password',
      ),
    ].filter((e) => !e.attrs.autocomplete || e.attrs.autocomplete === 'off');
    if (faltan.length) {
      falla(
        'sin-autocomplete',
        'Los campos de usuario o contraseña no declaran autocomplete, lo que dificulta usar gestores de contraseñas.',
        'autocomplete ausente u «off».',
      );
    } else cumple['3.3.8'] = 'Los campos declaran autocomplete.';
    const recupera = /olvid|forgot|recuper|restablec|reset/i;
    if (
      !enlaces.some((l) =>
        recupera.test(`${l.text} ${l.el.attrs.href || ''}`),
      ) &&
      !botones.some((b) => recupera.test(b.text))
    ) {
      falla(
        'sin-recuperacion',
        'No hay forma de recuperar la contraseña desde la pantalla de acceso.',
        `Enlaces encontrados: ${enlaces.filter((l) => l.text).length}.`,
      );
    }
    if (
      !/cuenta|solicit|contact|soporte|ayuda|registr|administrador/i.test(
        p.textoVisible,
      )
    ) {
      falla(
        'sin-ayuda-cuenta',
        'No se indica cómo obtener una cuenta ni a quién contactar.',
        'El texto visible no menciona cuenta, registro, soporte ni ayuda.',
      );
    }
    if (
      !p
        .todos('input')
        .some((e) => (e.attrs.type || '').toLowerCase() === 'checkbox')
    ) {
      falla(
        'sin-recordar',
        'No se ofrece «Mantener sesión iniciada» para usuarios frecuentes.',
        'Sin casillas de verificación en el formulario.',
      );
    }
  } else if (
    campos.length >= 3 &&
    !/ayuda|ejemplo|formato|obligatorio|help/i.test(p.textoVisible)
  ) {
    falla(
      'sin-ayuda',
      'El formulario no ofrece ayuda ni ejemplos de formato junto a los campos.',
      'El texto no incluye ayudas.',
    );
  }

  // Medidas tomadas con el navegador (solo en modo renderizado): contraste real y tamaño de los controles.
  if (medidas?.contraste?.revisados) {
    const { bajos, revisados } = medidas.contraste;
    if (bajos.length) {
      falla(
        'contraste-bajo',
        `${bajos.length} de ${revisados} textos no alcanzan el contraste mínimo de WCAG 1.4.3.`,
        `Ejemplos: ${bajos
          .slice(0, 3)
          .map((x) => `«${x.texto}» ${coma(x.razon)}:1`)
          .join('; ')}.`,
      );
    } else
      cumple['1.4.3'] =
        `Los ${revisados} textos medidos cumplen el contraste mínimo.`;
  }
  if (medidas?.objetivos?.revisados) {
    const { pequenos, revisados } = medidas.objetivos;
    if (pequenos.length) {
      falla(
        'objetivo-pequeno',
        `${pequenos.length} de ${revisados} controles miden menos de 24 × 24 px.`,
        `Ejemplos: ${pequenos
          .slice(0, 3)
          .map((x) => `${x.nombre} ${x.ancho}×${x.alto} px`)
          .join('; ')}.`,
      );
    } else
      cumple['2.5.8'] = `Los ${revisados} controles miden al menos 24 × 24 px.`;
  }

  // ---------- Resultados ----------
  const criterios: CriterioAuto[] = CRITERIOS_WCAG.map(
    ([codigo, nombre, nivel]) => {
      const clave = Object.entries(REGLAS).find(
        ([k, r]) => r.wcag === codigo && hallazgosPorClave[k],
      )?.[0];
      if (clave)
        return {
          codigo,
          nombre,
          nivel,
          estado: 'no_cumple',
          nota: hallazgosPorClave[clave].descripcion,
          mejora: REGLAS[clave].mejora,
        };
      if (cumple[codigo])
        return {
          codigo,
          nombre,
          nivel,
          estado: 'cumple',
          nota: cumple[codigo],
        };
      return {
        codigo,
        nombre,
        nivel,
        estado: 'sin_verificar',
        nota:
          PENDIENTE_A_MANO[codigo] ||
          'No aplica o no se puede comprobar de forma automática.',
      };
    },
  );
  const gestalt: PrincipioGestaltAuto[] = GESTALT.map((principio) => ({
    principio,
    estado: 'sin_verificar',
    nota: 'Requiere revisión visual de la pantalla renderizada.',
  }));

  const hallazgos: HallazgoAuto[] = Object.entries(hallazgosPorClave)
    .map(([clave, h]) => {
      const r = REGLAS[clave];
      return {
        clave,
        heuristica: r.heuristica,
        severidad: r.severidad,
        titulo: r.titulo,
        descripcion: h.descripcion,
        evidencia: h.evidencia,
        esfuerzo: r.esfuerzo,
        mejora: r.mejora,
      };
    })
    .sort((a, b) => b.severidad - a.severidad);

  // El menú lateral/superior (nav, aside) se separa del contenido: así la propuesta no mezcla el menú con la pantalla.
  const rangosMenu = p.abiertos
    .filter(
      (e) =>
        e.tag === 'nav' || e.tag === 'aside' || e.attrs.role === 'navigation',
    )
    .map((e) => p.interior(e))
    .filter((i) => i.start != null);
  const enMenu = (el: Elemento) =>
    rangosMenu.some(
      (i) => el.start >= (i.start ?? 0) && el.end <= (i.end ?? 0),
    );
  const etiquetaDe = (x: { text: string; alt: string; el: Elemento }) =>
    x.text || x.alt || x.el.attrs['aria-label'] || '';
  const tablas = p
    .todos('table')
    .slice(0, 3)
    .map((t) => {
      const i = p.interior(t);
      return {
        columnas: p
          .todos('th')
          .filter((h) => h.start >= (i.start ?? 0) && h.end <= (i.end ?? 0))
          .map((h) => p.interior(h).text)
          .filter(Boolean)
          .slice(0, 8),
      };
    })
    .filter((t) => t.columnas.length);
  const instantanea: InstantaneaPantalla = {
    url,
    tipoPagina,
    titulo,
    encabezados: encabezados
      .slice(0, 8)
      .map((h) => h.texto)
      .filter(Boolean),
    campos: campos.slice(0, 12).map((e) => ({
      tipo: (e.attrs.type || e.tag).toLowerCase(),
      nombre: e.attrs.name || '',
      etiqueta: (
        e.attrs['aria-label'] ||
        e.attrs.placeholder ||
        e.attrs.name ||
        ''
      ).slice(0, 60),
    })),
    botones: botones
      .filter((b) => !enMenu(b.el))
      .map(etiquetaDe)
      .filter(Boolean)
      .slice(0, 8),
    enlaces: enlaces
      .filter((l) => !enMenu(l.el))
      .map((l) => l.text)
      .filter(Boolean)
      .slice(0, 10),
    menu: enlaces
      .filter((l) => enMenu(l.el) && l.el.attrs.href !== undefined)
      .map((l) => l.text)
      .filter(Boolean)
      .slice(0, 12),
    tablas,
  };

  const advertencias: string[] = [];
  if (esSpa && !medidas) {
    advertencias.push(
      'La página parece construirse con JavaScript: el HTML descargado casi no tiene contenido. Activa «Renderizar con navegador» (en tu equipo) o pega su HTML renderizado con «Pegar HTML».',
    );
  }
  if (!p.elementos.length)
    advertencias.push('El texto recibido no parece contener etiquetas HTML.');

  return {
    url,
    tipoPagina,
    instantanea,
    hallazgos,
    criterios,
    gestalt,
    tareasSugeridas: tareasPorDefecto(tipoPagina),
    advertencias,
    medido: !!(medidas?.contraste?.revisados || medidas?.objetivos?.revisados),
    estadisticas: {
      campos: campos.length,
      imagenes: imagenes.length,
      enlaces: enlaces.length,
      botones: botones.length,
      encabezados: encabezados.length,
      formularios: formularios.length,
    },
  };
}

/** Tareas para la prueba con personas según el tipo de pantalla (la persona las edita después). */
export function tareasPorDefecto(tipo: TipoPagina): TareaSugerida[] {
  const T = (descripcion: string, criterioExito: string): TareaSugerida => ({
    descripcion,
    criterioExito,
  });
  if (tipo === 'login') {
    return [
      T(
        'Iniciar sesión con credenciales válidas',
        'Accede al sistema sin errores ni ayuda en menos de 30 s.',
      ),
      T(
        'Recuperar el acceso tras olvidar la contraseña',
        'Encuentra la opción de recuperación en menos de 20 s.',
      ),
      T(
        'Solicitar una cuenta nueva o ayuda',
        'Identifica a quién o dónde pedir acceso en menos de 30 s.',
      ),
    ];
  }
  if (tipo === 'formulario') {
    return [
      T(
        'Completar y enviar el formulario',
        'Envía sin errores en menos de 90 s.',
      ),
      T(
        'Corregir un error de validación',
        'Corrige el error sin ayuda usando el mensaje.',
      ),
      T(
        'Encontrar ayuda sobre un campo',
        'Encuentra la ayuda en menos de 20 s.',
      ),
    ];
  }
  return [
    T(
      'Encontrar la acción principal',
      'Señala la acción principal en menos de 10 s.',
    ),
    T(
      'Recorrer el contenido solo con teclado',
      'Alcanza todos los controles con Tab en orden lógico.',
    ),
    T(
      'Volver o salir de la pantalla',
      'Sale sin perder información en menos de 20 s.',
    ),
  ];
}
