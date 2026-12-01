import type { ConfigService } from '@nestjs/config';
import { AiService } from './ai.service';
import { GeminiService } from './gemini.service';
import { sintetizarPropuesta, numeroHeuristica, escaparHtml } from './propuesta-synthesizer';
import { MAX_HTML, sanitizarHtml } from './sanitizar-html';
import type { PropuestaInterfazDto } from './dto/propuesta-interfaz.dto';

const LOGIN: PropuestaInterfazDto = {
  sistema: { nombre: 'Autosolución Mecánica', url: 'https://ejemplo.test/login' },
  hallazgos: [
    { heuristica: 'H1 · Visibilidad del estado', pantalla: 'Inicio de sesión', problema: 'No hay mensaje mientras se verifica el acceso', severidad: 3 },
    { heuristica: 'H9 · Recuperación de errores', pantalla: 'Inicio de sesión', problema: 'El error de contraseña no explica qué hacer', severidad: 4, mejora: 'Explicar la causa y ofrecer recuperar la contraseña' },
    { heuristica: 'H3 · Control y libertad', problema: 'No existe un botón para cancelar', severidad: 1 },
  ],
  criterios: [{ criterio: 'Contraste del texto (1.4.3)', estado: 'no_cumple', mejora: 'Subir el contraste a 4.5:1' }],
  tareas: [
    { tarea: 'Iniciar sesión', resultado: 'con_ayuda', comentario: 'No supo si había que usar el correo' },
    { tarea: 'Buscar un servicio', resultado: 'si', comentario: 'Sin problemas' },
  ],
};

describe('sanitizarHtml', () => {
  it('conserva el HTML y los estilos inofensivos', () => {
    const html = '<style>p{color:#111}</style><main><h1 id="t">Hola</h1><p class="a">ok</p></main>';
    expect(sanitizarHtml(html)).toBe(html);
  });

  it('elimina scripts, también con mayúsculas y entre etiquetas', () => {
    expect(sanitizarHtml('<p>a</p><SCRIPT>alert(1)</SCRIPT><p>b</p>')).toBe('<p>a</p><p>b</p>');
    expect(sanitizarHtml('<script src="https://x.test/a.js"></script>')).toBe('');
  });

  it('no deja armar una etiqueta script con una evasión anidada', () => {
    const r = sanitizarHtml('<scr<script>x</script>ipt>alert(1)</scr<script>x</script>ipt>');
    expect(r.toLowerCase()).not.toContain('<script');
    expect(r.toLowerCase()).not.toContain('alert(1)</');
  });

  it('elimina atributos de eventos pero conserva los demás', () => {
    const r = sanitizarHtml('<p onclick="x()" class="a" onmouseover=alert(1)>t</p>');
    expect(r).not.toMatch(/on[a-z]+\s*=/i);
    expect(r).toContain('class="a"');
  });

  it('elimina imágenes, iframes, svg y objetos', () => {
    const r = sanitizarHtml('<img src=x onerror=alert(1)><iframe src="https://x.test"></iframe><svg onload=alert(1)></svg><object data="x"></object><p>ok</p>');
    expect(r).toBe('<p>ok</p>');
  });

  it('solo deja enlaces internos', () => {
    const r = sanitizarHtml(
      '<a href="#ayuda">a</a><a href="https://evil.test">b</a><a href="javascript:alert(1)">c</a><a href=data:text/html;base64,AAA>d</a><a href="//evil.test">e</a>',
    );
    expect(r).toContain('href="#ayuda"');
    expect(r).not.toMatch(/evil|javascript|data:/i);
  });

  it('elimina recursos externos y expresiones de CSS', () => {
    const r = sanitizarHtml('<style>@import url(https://evil.test/a.css);div{background:url(https://evil.test/x.png);width:expression(alert(1))}</style>');
    expect(r).not.toMatch(/evil|@import|expression/i);
  });

  it('elimina formularios con destino y metaetiquetas', () => {
    const r = sanitizarHtml('<meta http-equiv="refresh" content="0;url=https://evil.test"><form action="https://evil.test"><button formaction="https://evil.test">x</button></form>');
    expect(r).not.toMatch(/evil|<meta|action/i);
  });

  it('rechaza contenido demasiado largo', () => {
    expect(sanitizarHtml('a'.repeat(MAX_HTML + 1))).toBe('');
  });
});

describe('funciones de apoyo', () => {
  it('extrae el número de heurística de distintos formatos', () => {
    expect(numeroHeuristica('H3 · Control')).toBe(3);
    expect(numeroHeuristica('h10')).toBe(10);
    expect(numeroHeuristica('7 Flexibilidad')).toBe(7);
    expect(numeroHeuristica('H11')).toBeNull();
    expect(numeroHeuristica('Otra')).toBeNull();
  });

  it('escapa el HTML del texto del usuario', () => {
    expect(escaparHtml('<b>"A" & \'B\'</b>')).toBe('&lt;b&gt;&quot;A&quot; &amp; &#39;B&#39;&lt;/b&gt;');
  });
});

describe('sintetizarPropuesta (modo simulado)', () => {
  it('propone una pantalla de inicio de sesión cuando los hallazgos hablan de acceso', () => {
    const r = sintetizarPropuesta(LOGIN);
    expect(r.origen).toBe('mock');
    expect(r.prototipo.titulo).toBe('Inicio de sesión mejorado');
    expect(r.prototipo.html).toContain('<label for="correo">');
    expect(r.prototipo.html).toContain('Autosolución Mecánica');
    expect(r.resumen).toContain('3 hallazgos heurísticos');
    expect(r.resumen).toContain('1 criterio de accesibilidad');
    expect(r.resumen).toContain('1 tarea con problemas');
  });

  it('el prototipo aplica los hallazgos recibidos', () => {
    const html = sintetizarPropuesta(LOGIN).prototipo.html;
    expect(html).toContain('role="status"'); // H1
    expect(html).toContain('role="alert"'); // H9
    expect(html).toContain('Cancelar'); // H3
    expect(html).toContain('Saltar al contenido');
    expect(html).toContain(':focus-visible');
  });

  it('no incluye lo que los hallazgos no piden', () => {
    const html = sintetizarPropuesta({ ...LOGIN, hallazgos: [LOGIN.hallazgos[0]] }).prototipo.html;
    expect(html).not.toContain('role="alert"');
    expect(html).not.toContain('Cancelar');
  });

  it('ordena los cambios por severidad y los vincula con su principio', () => {
    const r = sintetizarPropuesta(LOGIN);
    expect(r.cambios[0].problema).toContain('error de contraseña');
    expect(r.cambios[0].cambio).toContain('recuperar la contraseña');
    expect(r.cambios[0].principio).toContain('Nielsen H9');
    expect(r.cambios.some((c) => c.principio.includes('WCAG'))).toBe(true);
    expect(r.cambios.some((c) => c.principio.includes('ISO 9241-11'))).toBe(true);
  });

  it('usa una pantalla principal cuando no se habla de acceso', () => {
    const r = sintetizarPropuesta({
      sistema: { nombre: 'Tienda' },
      hallazgos: [{ heuristica: 'H8 · Minimalista', problema: 'Demasiados botones en el inicio', severidad: 2 }],
      criterios: [],
      tareas: [],
    });
    expect(r.prototipo.titulo).toBe('Pantalla principal mejorada');
    expect(r.prototipo.html).toContain('role="search"');
  });

  it('escapa el nombre del sistema en el HTML', () => {
    const r = sintetizarPropuesta({ ...LOGIN, sistema: { nombre: '<img src=x onerror=alert(1)>' } });
    expect(r.prototipo.html).not.toContain('<img');
    expect(r.prototipo.html).toContain('&lt;img');
  });

  it('el HTML propuesto ya está limpio', () => {
    const { html } = sintetizarPropuesta(LOGIN).prototipo;
    expect(sanitizarHtml(html)).toBe(html);
    expect(html.length).toBeLessThan(MAX_HTML);
  });

  it('es determinista', () => {
    expect(sintetizarPropuesta(LOGIN)).toEqual(sintetizarPropuesta(LOGIN));
  });
});

function servicio(respuesta: unknown) {
  const gemini = { proponer: jest.fn().mockResolvedValue(respuesta) };
  return new AiService(gemini as unknown as GeminiService);
}

const HTML_IA = `<style>body{font:16px system-ui}</style><main><h1>Entrar</h1><form><label for="x">Correo</label><input id="x" type="email"><button type="submit">Entrar</button></form></main>${'<!-- relleno -->'.repeat(12)}<p>${'texto '.repeat(20)}</p>`;
const COMPLETA = {
  resumen: 'Se simplifica el acceso y se aclaran los errores.',
  cambios: [{ problema: 'Error confuso', cambio: 'Explicar la causa', principio: 'Nielsen H9' }],
  prototipo: { titulo: 'Entrar', html: HTML_IA },
};

describe('AiService.proponerInterfaz', () => {
  it('usa el modo simulado cuando Gemini no responde', async () => {
    expect(await servicio(null).proponerInterfaz(LOGIN)).toEqual(sintetizarPropuesta(LOGIN));
  });

  it('usa los datos de Gemini cuando son válidos y limpia el HTML', async () => {
    const r = await servicio({ ...COMPLETA, prototipo: { titulo: 'Entrar', html: `${HTML_IA}<script>alert(1)</script><p onclick="x()">a</p>` } }).proponerInterfaz(LOGIN);
    expect(r.origen).toBe('gemini');
    expect(r.resumen).toBe(COMPLETA.resumen);
    expect(r.cambios).toEqual(COMPLETA.cambios);
    expect(r.prototipo.html).not.toMatch(/<script|onclick/i);
    expect(r.prototipo.html).toContain('<label for="x">');
  });

  it('reemplaza por el prototipo simulado un HTML vacío, corto o demasiado largo', async () => {
    const base = sintetizarPropuesta(LOGIN);
    for (const html of ['', '<p>x</p>', 'a'.repeat(MAX_HTML + 5), '<script>alert(1)</script>']) {
      const r = await servicio({ ...COMPLETA, prototipo: { titulo: 'X', html } }).proponerInterfaz(LOGIN);
      expect(r.prototipo.html).toBe(base.prototipo.html);
      expect(r.origen).toBe('gemini');
    }
  });

  it('rellena los campos inválidos o ausentes desde el modo simulado', async () => {
    const base = sintetizarPropuesta(LOGIN);
    const r = await servicio({ resumen: '  ', cambios: [{ problema: '', cambio: 'x', principio: 'y' }, 'texto'], prototipo: null }).proponerInterfaz(LOGIN);
    expect(r.resumen).toBe(base.resumen);
    expect(r.cambios).toEqual(base.cambios);
    expect(r.prototipo).toEqual(base.prototipo);
  });

  it('usa el modo simulado si Gemini devuelve un objeto vacío', async () => {
    expect((await servicio({}).proponerInterfaz(LOGIN)).origen).toBe('mock');
  });

  it('limita la cantidad de cambios', async () => {
    const muchos = Array.from({ length: 15 }, (_, i) => ({ problema: `p${i}`, cambio: `c${i}`, principio: 'z' }));
    expect((await servicio({ ...COMPLETA, cambios: muchos }).proponerInterfaz(LOGIN)).cambios).toHaveLength(10);
  });

  it('rechaza una petición sin ningún problema que atender', async () => {
    const vacio = { sistema: { nombre: 'X' }, hallazgos: [], criterios: [], tareas: [{ tarea: 'T', resultado: 'si' as const, comentario: 'ok' }] };
    await expect(servicio(null).proponerInterfaz(vacio)).rejects.toThrow('Registra al menos un hallazgo');
  });
});

describe('GeminiService.proponer', () => {
  afterEach(() => jest.restoreAllMocks());

  function crear(valores: Record<string, string | undefined>) {
    return new GeminiService({ get: jest.fn((k: string) => valores[k]) } as unknown as ConfigService);
  }

  it('devuelve null y no llama a fetch sin clave', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    expect(await crear({}).proponer(LOGIN)).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('envía los hallazgos y pide el esquema de la propuesta', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(COMPLETA) }] } }] }),
    } as unknown as Response);
    const r = await crear({ GEMINI_API_KEY: 'clave-de-prueba' }).proponer(LOGIN);
    expect(r).toEqual(COMPLETA);

    const cuerpo = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
    const texto: string = cuerpo.contents[0].parts[0].text;
    expect(texto).toContain('Sistema evaluado: Autosolución Mecánica');
    expect(texto).toContain('H9 · Recuperación de errores');
    expect(texto).toContain('severidad 4/4');
    expect(texto).toContain('Contraste del texto (1.4.3) (no_cumple)');
    expect(texto).toContain('resultado: con_ayuda');
    expect(cuerpo.systemInstruction.parts[0].text).toContain('sin JavaScript');
    expect(cuerpo.generationConfig.responseSchema.required).toEqual(['resumen', 'cambios', 'prototipo']);
  });
});
