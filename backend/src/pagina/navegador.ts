// Modo navegador: abre la página con Chrome o Edge reales (playwright-core, sin descargar otro navegador),
// ejecuta su JavaScript y mide lo que el análisis estático no puede: contraste y tamaño de controles.
// Para pantallas con login se abre una ventana VISIBLE: la persona inicia sesión ella misma y la sesión vive
// solo en memoria mientras la ventana siga abierta. La aplicación nunca escribe ni guarda contraseñas: solo
// navega (GET) por enlaces del mismo sitio y nunca pulsa botones ni envía formularios.
import { ErrorPagina } from './descarga';
import type { CapturaPantalla, MedidasNavegador } from './pagina.types';

// Tipos mínimos de lo que se usa de playwright-core (es una dependencia opcional).
interface PaginaNav {
  goto(
    url: string,
    opciones?: { waitUntil?: string; timeout?: number },
  ): Promise<unknown>;
  evaluate<T>(codigo: string): Promise<T>;
  waitForLoadState(
    estado: string,
    opciones?: { timeout?: number },
  ): Promise<void>;
  waitForTimeout(ms: number): Promise<void>;
  url(): string;
  title(): Promise<string>;
}
interface NavegadorNav {
  newPage(opciones?: {
    viewport: { width: number; height: number };
  }): Promise<PaginaNav>;
  newContext(opciones?: {
    viewport: null;
  }): Promise<{ newPage(): Promise<PaginaNav> }>;
  on(evento: 'disconnected', cb: () => void): void;
  close(): Promise<void>;
}
interface Chromium {
  launch(opciones: {
    channel: string;
    headless: boolean;
  }): Promise<NavegadorNav>;
}

const ENLACE_A_OMITIR =
  /logout|signout|salir|cerrar|eliminar|delete|borrar|remove|destroy/i;

async function lanzar(oculto: boolean): Promise<NavegadorNav> {
  let chromium: Chromium;
  try {
    // El nombre va en una variable para que TypeScript no exija el paquete al compilar sin él.
    const paquete = 'playwright-core';
    ({ chromium } = (await import(paquete)) as { chromium: Chromium });
  } catch {
    throw new ErrorPagina(
      'Falta la dependencia playwright-core. Ejecuta «npm install» en la carpeta backend.',
      501,
    );
  }
  let ultimoError: unknown;
  for (const canal of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel: canal, headless: oculto });
    } catch (e) {
      ultimoError = e;
    }
  }
  const detalle =
    ultimoError instanceof Error
      ? ` (${ultimoError.message.split('\n')[0]})`
      : '';
  throw new ErrorPagina(
    `No se encontró Google Chrome ni Microsoft Edge en este equipo para abrir el navegador.${detalle}`,
    501,
  );
}

/**
 * Se ejecuta DENTRO de la página: mide contraste y controles y devuelve el HTML sin datos de tablas ni valores
 * de campos. Va como texto porque se serializa al navegador y usa objetos que Node no tiene (document, window).
 */
const EN_PAGINA = `(() => {
  const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]); };
  const bgOf = (el) => { while (el) { const b = getComputedStyle(el).backgroundColor; const m = b.match(/[\\d.]+/g); if (m && (m.length < 4 || Number(m[3]) > 0.5)) return b; el = el.parentElement; } return 'rgb(255,255,255)'; };
  const bajos = []; let revisados = 0;
  for (const el of document.querySelectorAll('body *')) {
    if (![...el.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim())) continue;
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    if (!r.width || !r.height || s.visibility === 'hidden' || s.display === 'none') continue;
    const a = lum(s.color), b = lum(bgOf(el)); const razon = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const px = parseFloat(s.fontSize); const grande = px >= 24 || (px >= 18.66 && Number(s.fontWeight) >= 700);
    revisados++;
    if (razon < (grande ? 3 : 4.5)) bajos.push({ texto: el.innerText.trim().slice(0, 30), razon: Math.round(razon * 100) / 100 });
  }
  const controles = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; });
  const pequenos = controles.filter((e) => { const r = e.getBoundingClientRect(); return r.width < 24 || r.height < 24; })
    .map((e) => { const r = e.getBoundingClientRect(); return { nombre: (e.innerText || e.getAttribute('aria-label') || e.name || e.tagName).trim().slice(0, 25), ancho: Math.round(r.width), alto: Math.round(r.height) }; });
  const copia = document.documentElement.cloneNode(true);
  copia.querySelectorAll('script,style,svg,noscript').forEach((e) => e.remove());
  copia.querySelectorAll('tbody tr').forEach((tr, i) => { if (i > 1) tr.remove(); else tr.querySelectorAll('td').forEach((td) => { td.textContent = '[dato]'; }); });
  copia.querySelectorAll('input,textarea').forEach((e) => e.removeAttribute('value'));
  copia.querySelectorAll('[src]').forEach((e) => e.setAttribute('src', 'x'));
  const base = location.origin;
  const enlaces = [...document.querySelectorAll('a[href]')].map((a) => ({ href: a.href, texto: (a.innerText || '').trim() }))
    .filter((l) => l.href.startsWith(base) && !l.href.includes('#') && !l.href.includes('?'));
  return { html: '<!doctype html>' + copia.outerHTML, medidas: { contraste: { revisados, bajos: bajos.slice(0, 50) }, objetivos: { revisados: controles.length, pequenos: pequenos.slice(0, 50) } }, enlaces, urlFinal: location.href };
})()`;

interface LecturaPagina {
  html: string;
  medidas: MedidasNavegador;
  enlaces: { href: string; texto: string }[];
  urlFinal: string;
}

async function asentar(pagina: PaginaNav): Promise<void> {
  await pagina
    .waitForLoadState('networkidle', { timeout: 8000 })
    .catch(() => undefined);
  await pagina.waitForTimeout(500);
}

/** Renderiza una dirección sin login (ventana oculta) y devuelve su HTML ya ejecutado y las medidas. */
export async function renderizarPagina(url: string): Promise<CapturaPantalla> {
  const navegador = await lanzar(true);
  try {
    const pagina = await navegador.newPage({
      viewport: { width: 1280, height: 800 },
    });
    await pagina
      .goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 })
      .catch((e: unknown) => {
        throw new ErrorPagina(
          `No se pudo abrir la página: ${String(e instanceof Error ? e.message : e).split('\n')[0]}`,
          502,
        );
      });
    await asentar(pagina);
    const r = await pagina.evaluate<LecturaPagina>(EN_PAGINA);
    return { url: r.urlFinal, html: r.html, medidas: r.medidas };
  } finally {
    await navegador.close();
  }
}

// ---------- Sesión con ventana visible (para pantallas con login) ----------
let sesion: { navegador: NavegadorNav; pagina: PaginaNav } | null = null;

export interface EstadoSesion {
  abierta: boolean;
  url?: string;
  titulo?: string;
}

export async function estadoSesion(): Promise<EstadoSesion> {
  if (!sesion) return { abierta: false };
  try {
    return {
      abierta: true,
      url: sesion.pagina.url(),
      titulo: await sesion.pagina.title(),
    };
  } catch {
    sesion = null;
    return { abierta: false };
  }
}

export async function cerrarSesion(): Promise<void> {
  if (!sesion) return;
  const { navegador } = sesion;
  sesion = null;
  await navegador.close().catch(() => undefined);
}

export async function abrirSesion(url: string): Promise<EstadoSesion> {
  await cerrarSesion();
  const navegador = await lanzar(false);
  const contexto = await navegador.newContext({ viewport: null });
  const pagina = await contexto.newPage();
  navegador.on('disconnected', () => {
    if (sesion?.navegador === navegador) sesion = null;
  });
  sesion = { navegador, pagina };
  await pagina
    .goto(url, { waitUntil: 'domcontentloaded', timeout: 20000 })
    .catch(() => undefined);
  return estadoSesion();
}

/** Despliega los grupos del menú lateral (solo botones que no navegan ni cierran sesión) para ver todos sus enlaces. */
async function desplegarMenus(pagina: PaginaNav): Promise<void> {
  const omitir = `${ENLACE_A_OMITIR.source}|instalar|modo |zoom|%`;
  await pagina.evaluate(`(() => {
    const omitir = new RegExp(${JSON.stringify(omitir)}, 'i');
    for (const b of document.querySelectorAll('aside button, nav button')) {
      if (b.closest('a') || omitir.test(b.innerText + ' ' + (b.getAttribute('aria-label') || ''))) continue;
      if (b.getAttribute('aria-expanded') === 'false') b.click();
    }
  })()`);
  await pagina.waitForTimeout(500);
}

const esRutaDeAcceso = (url: string) =>
  /login|iniciar-sesion|signin/i.test(new URL(url).pathname);

/** Captura la pantalla actual y las pantallas enlazadas del mismo sitio (solo navegación GET, sin pulsar nada). */
export async function capturarSesion(
  opciones: { maxPantallas?: number; soloActual?: boolean } = {},
): Promise<CapturaPantalla[]> {
  const { maxPantallas = 12, soloActual = false } = opciones;
  if (!sesion)
    throw new ErrorPagina(
      'No hay una ventana abierta. Pulsa «Abrir navegador» primero.',
      409,
    );
  const { pagina } = sesion;
  await asentar(pagina);
  await desplegarMenus(pagina);
  const primera = await pagina.evaluate<LecturaPagina>(EN_PAGINA);
  const pantallas: CapturaPantalla[] = [
    { url: primera.urlFinal, html: primera.html, medidas: primera.medidas },
  ];
  if (!soloActual) {
    const vistas = new Set([new URL(primera.urlFinal).pathname]);
    const cola = primera.enlaces
      .filter((l) => !ENLACE_A_OMITIR.test(`${l.href} ${l.texto}`))
      .filter((l) => {
        const ruta = new URL(l.href).pathname;
        if (vistas.has(ruta)) return false;
        vistas.add(ruta);
        return true;
      });
    for (const enlace of cola.slice(0, Math.max(0, maxPantallas - 1))) {
      try {
        await pagina.goto(enlace.href, {
          waitUntil: 'domcontentloaded',
          timeout: 20000,
        });
        await asentar(pagina);
        await desplegarMenus(pagina);
        const r = await pagina.evaluate<LecturaPagina>(EN_PAGINA);
        // Si la sesión no llegó a esa pantalla, el sitio devuelve al acceso: se omite.
        if (esRutaDeAcceso(r.urlFinal) && !esRutaDeAcceso(primera.urlFinal))
          continue;
        pantallas.push({ url: r.urlFinal, html: r.html, medidas: r.medidas });
      } catch {
        /* pantalla inaccesible: se omite */
      }
    }
    await pagina
      .goto(primera.urlFinal, { waitUntil: 'domcontentloaded' })
      .catch(() => undefined);
  }
  return pantallas;
}
