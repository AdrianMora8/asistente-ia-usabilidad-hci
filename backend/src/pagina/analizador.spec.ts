import { analizarHtml, tareasPorDefecto } from './analizador';

const LOGIN_MALO = `<!doctype html><html><head></head><body>
<div class="caja"><img src="/logo.png">
<form><input type="text" placeholder="Correo"><input type="password" placeholder="Clave">
<button>Iniciar sesión</button><button class="btn-instalar">Instalar aplicación</button></form></div></body></html>`;

const LOGIN_BUENO = `<!doctype html><html lang="es"><head><title>Acceso al sistema</title>
<meta name="viewport" content="width=device-width, initial-scale=1"></head><body>
<a href="#contenido">Saltar al contenido</a>
<main id="contenido"><h1>Iniciar sesión</h1>
<form><label for="c">Correo</label><input id="c" type="email" autocomplete="username">
<label for="k">Contraseña</label><input id="k" type="password" autocomplete="current-password">
<label><input type="checkbox"> Mantener sesión iniciada</label>
<button>Entrar</button><a href="/recuperar">¿Olvidaste tu contraseña?</a>
<p>¿No tienes cuenta? Solicítala al administrador.</p>
<div role="status"></div></form></main></body></html>`;

const claves = (html: string) =>
  analizarHtml(html).hallazgos.map((h) => h.clave);

describe('analizarHtml', () => {
  it('detecta un login y los problemas que se pueden comprobar leyendo el HTML', () => {
    const r = analizarHtml(LOGIN_MALO, { url: 'https://sitio.com/login' });
    expect(r.tipoPagina).toBe('login');
    expect(r.url).toBe('https://sitio.com/login');
    expect(claves(LOGIN_MALO)).toEqual(
      expect.arrayContaining([
        'sin-etiquetas',
        'imagenes-sin-alt',
        'sin-lang',
        'sin-titulo',
        'sin-viewport',
        'sin-h1',
        'sin-main',
        'sin-autocomplete',
        'sin-estado',
        'sin-recuperacion',
        'sin-ayuda-cuenta',
        'sin-recordar',
      ]),
    );
  });

  it('cada hallazgo cita su evidencia, una heurística válida y una mejora', () => {
    for (const h of analizarHtml(LOGIN_MALO).hallazgos) {
      expect(h.evidencia.length).toBeGreaterThan(0);
      expect(h.descripcion.length).toBeGreaterThan(0);
      expect(h.mejora.length).toBeGreaterThan(0);
      expect(h.heuristica).toBeGreaterThanOrEqual(1);
      expect(h.heuristica).toBeLessThanOrEqual(10);
      expect([1, 2, 3]).toContain(h.severidad);
    }
  });

  it('ordena los hallazgos de la severidad más alta a la más baja', () => {
    const sev = analizarHtml(LOGIN_MALO).hallazgos.map((h) => h.severidad);
    expect(sev).toEqual([...sev].sort((a, b) => b - a));
  });

  it('no inventa hallazgos en un login bien hecho', () => {
    expect(claves(LOGIN_BUENO)).toEqual([]);
  });

  it('marca como cumplidos los criterios que sí comprobó y deja el resto sin verificar', () => {
    const r = analizarHtml(LOGIN_BUENO);
    const estado = (codigo: string) =>
      r.criterios.find((c) => c.codigo === codigo)?.estado;
    expect(estado('3.1.1')).toBe('cumple');
    expect(estado('2.4.2')).toBe('cumple');
    expect(estado('1.3.1')).toBe('cumple');
    // Contraste, teclado y errores no se pueden medir sin navegador ni prueba manual.
    expect(estado('1.4.3')).toBe('sin_verificar');
    expect(estado('2.1.1')).toBe('sin_verificar');
    expect(estado('3.3.1')).toBe('sin_verificar');
    expect(r.gestalt.every((g) => g.estado === 'sin_verificar')).toBe(true);
  });

  it('marca como «no cumple» el criterio de cada hallazgo que lo afecta', () => {
    const r = analizarHtml(LOGIN_MALO);
    const estado = (codigo: string) =>
      r.criterios.find((c) => c.codigo === codigo)?.estado;
    expect(estado('3.1.1')).toBe('no_cumple');
    expect(estado('1.1.1')).toBe('no_cumple');
    expect(estado('1.3.1')).toBe('no_cumple');
    // El criterio que falla trae cómo corregirlo; el que cumple no.
    expect(r.criterios.find((c) => c.codigo === '3.1.1')?.mejora).toContain(
      'lang',
    );
    expect(
      analizarHtml(LOGIN_BUENO).criterios.find((c) => c.codigo === '3.1.1')
        ?.mejora,
    ).toBeUndefined();
  });

  it('detecta saltos de encabezados, zoom bloqueado y tabindex positivo', () => {
    const html = `<html lang="es"><head><title>Prueba</title><meta name="viewport" content="width=device-width, user-scalable=no"></head>
      <body><main><h1>Uno</h1><h3>Tres</h3><button tabindex="3">Ok</button></main></body></html>`;
    expect(claves(html)).toEqual(
      expect.arrayContaining(['sin-h1', 'zoom-bloqueado', 'foco-positivo']),
    );
  });

  it('detecta botones y enlaces sin nombre accesible, pero no las anclas sin destino', () => {
    const malo = `<html lang="es"><head><title>Prueba</title></head><body><main><h1>A</h1><button><svg></svg></button></main></body></html>`;
    expect(claves(malo)).toContain('controles-sin-nombre');
    const ancla = `<html lang="es"><head><title>Prueba</title></head><body><main><h1>A</h1><a name="x"></a><button>Ok</button></main></body></html>`;
    expect(claves(ancla)).not.toContain('controles-sin-nombre');
  });

  it('reconoce la etiqueta que envuelve al campo y la que se asocia por id', () => {
    const html = `<html lang="es"><head><title>Prueba</title></head><body><main><h1>A</h1>
      <label>Nombre <input type="text"></label><label for="x">Edad</label><input id="x" type="text"></main></body></html>`;
    expect(claves(html)).not.toContain('sin-etiquetas');
  });

  it('pide ayuda en formularios largos que no explican su formato', () => {
    const html = `<html lang="es"><head><title>Registro</title></head><body><main><h1>Registro</h1><form>
      <label for="a">A</label><input id="a"><label for="b">B</label><input id="b"><label for="c">C</label><input id="c"></form></main></body></html>`;
    const r = analizarHtml(html);
    expect(r.tipoPagina).toBe('formulario');
    expect(r.hallazgos.map((h) => h.clave)).toContain('sin-ayuda');
  });

  it('usa las medidas del navegador para el contraste y el tamaño de los controles', () => {
    const medidas = {
      contraste: { revisados: 40, bajos: [{ texto: 'Correo', razon: 3.76 }] },
      objetivos: {
        revisados: 10,
        pequenos: [{ nombre: 'x', ancho: 16, alto: 16 }],
      },
    };
    const r = analizarHtml(LOGIN_BUENO, { medidas });
    expect(r.medido).toBe(true);
    const contraste = r.hallazgos.find((h) => h.clave === 'contraste-bajo');
    expect(contraste?.evidencia).toContain('3,76:1');
    expect(r.hallazgos.map((h) => h.clave)).toContain('objetivo-pequeno');
    expect(r.criterios.find((c) => c.codigo === '1.4.3')?.estado).toBe(
      'no_cumple',
    );
    expect(r.criterios.find((c) => c.codigo === '2.5.8')?.estado).toBe(
      'no_cumple',
    );
  });

  it('con medidas sin problemas marca esos criterios como cumplidos', () => {
    const medidas = {
      contraste: { revisados: 12, bajos: [] },
      objetivos: { revisados: 5, pequenos: [] },
    };
    const r = analizarHtml(LOGIN_BUENO, { medidas });
    expect(r.criterios.find((c) => c.codigo === '1.4.3')?.estado).toBe(
      'cumple',
    );
    expect(r.criterios.find((c) => c.codigo === '2.5.8')?.estado).toBe(
      'cumple',
    );
  });

  it('sin medidas el análisis no se declara medido', () => {
    expect(analizarHtml(LOGIN_MALO).medido).toBe(false);
  });

  it('advierte cuando la página parece construirse con JavaScript', () => {
    const spa = `<html><head><script src="app.js"></script></head><body><div id="root"></div></body></html>`;
    expect(analizarHtml(spa).advertencias.join(' ')).toContain('JavaScript');
  });

  it('advierte cuando el texto no parece HTML', () => {
    expect(
      analizarHtml('esto no tiene etiquetas').advertencias.join(' '),
    ).toContain('no parece contener etiquetas');
  });

  it('guarda cómo es la pantalla separando el menú del contenido', () => {
    const html = `<html lang="es"><head><title>Clientes</title></head><body>
      <nav><a href="/inicio">Inicio</a><a href="/clientes">Clientes</a></nav>
      <main><h1>Clientes</h1><button>Nuevo cliente</button><a href="/ayuda">Ayuda</a>
      <table><thead><tr><th>Nombre</th><th>Correo</th></tr></thead></table></main></body></html>`;
    const { instantanea } = analizarHtml(html, {
      url: 'https://sitio.com/clientes',
    });
    expect(instantanea.titulo).toBe('Clientes');
    expect(instantanea.encabezados).toEqual(['Clientes']);
    expect(instantanea.menu).toEqual(['Inicio', 'Clientes']);
    expect(instantanea.botones).toEqual(['Nuevo cliente']);
    expect(instantanea.enlaces).toEqual(['Ayuda']);
    expect(instantanea.tablas).toEqual([{ columnas: ['Nombre', 'Correo'] }]);
  });

  it('cuenta lo que revisó', () => {
    const { estadisticas } = analizarHtml(LOGIN_BUENO);
    expect(estadisticas.campos).toBe(3);
    expect(estadisticas.formularios).toBe(1);
    expect(estadisticas.botones).toBe(1);
  });
});

describe('tareasPorDefecto', () => {
  it('propone tareas distintas según el tipo de pantalla', () => {
    const login = tareasPorDefecto('login').map((t) => t.descripcion);
    expect(login.join(' ')).toContain('Recuperar el acceso');
    expect(
      tareasPorDefecto('formulario')
        .map((t) => t.descripcion)
        .join(' '),
    ).toContain('Completar y enviar');
    expect(
      tareasPorDefecto('generica')
        .map((t) => t.descripcion)
        .join(' '),
    ).toContain('acción principal');
  });

  it('cada tarea trae su criterio de éxito', () => {
    for (const tipo of ['login', 'formulario', 'generica'] as const) {
      for (const t of tareasPorDefecto(tipo))
        expect(t.criterioExito.length).toBeGreaterThan(0);
    }
  });
});
