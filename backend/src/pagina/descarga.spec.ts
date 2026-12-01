import { descargarPagina, ErrorPagina, validarUrl } from './descarga';

const html = (
  cuerpo = '<html><body>hola</body></html>',
  cabeceras: Record<string, string> = {},
  estado = 200,
) =>
  new Response(cuerpo, {
    status: estado,
    headers: { 'content-type': 'text/html; charset=utf-8', ...cabeceras },
  });

async function mensaje(promesa: Promise<unknown>): Promise<string> {
  try {
    await promesa;
  } catch (e) {
    if (e instanceof ErrorPagina)
      return String((e.getResponse() as { message: string }).message);
    throw e;
  }
  return '';
}

describe('validarUrl', () => {
  it('acepta http y https con una IP pública', async () => {
    expect((await validarUrl('https://8.8.8.8/login')).hostname).toBe(
      '8.8.8.8',
    );
    expect((await validarUrl('http://1.1.1.1')).protocol).toBe('http:');
  });

  it('rechaza lo que no es una URL', async () => {
    expect(await mensaje(validarUrl('esto no es una url'))).toContain(
      'no es válida',
    );
  });

  it('rechaza protocolos distintos de http y https', async () => {
    expect(await mensaje(validarUrl('file:///etc/passwd'))).toContain(
      'http o https',
    );
    expect(await mensaje(validarUrl('javascript:alert(1)'))).toContain(
      'http o https',
    );
  });

  it('rechaza credenciales dentro de la URL', async () => {
    expect(
      await mensaje(validarUrl('https://usuario:clave@8.8.8.8/')),
    ).toContain('usuario ni contraseña');
  });

  it.each([
    'http://localhost/',
    'http://127.0.0.1/',
    'http://10.0.0.5/',
    'http://192.168.1.10/',
    'http://172.16.0.1/',
    'http://169.254.169.254/',
    'http://[::1]/',
    'http://100.64.0.1/',
  ])('rechaza la dirección local o privada %s', async (url) => {
    expect(await mensaje(validarUrl(url))).toContain(
      'locales o de red privada',
    );
  });

  it('acepta una dirección local cuando se permite expresamente', async () => {
    expect(
      (
        await validarUrl('http://localhost:5173/login', {
          permitirPrivada: true,
        })
      ).hostname,
    ).toBe('localhost');
  });
});

describe('descargarPagina', () => {
  it('devuelve el HTML y la URL final', async () => {
    const r = await descargarPagina('https://8.8.8.8/', {
      descargador: () => Promise.resolve(html('<html><body>ok</body></html>')),
    });
    expect(r.html).toContain('ok');
    expect(r.urlFinal).toBe('https://8.8.8.8/');
    expect(r.truncada).toBe(false);
  });

  it('sigue las redirecciones y las vuelve a validar', async () => {
    const visitadas: string[] = [];
    const r = await descargarPagina('https://8.8.8.8/a', {
      descargador: (url) => {
        visitadas.push(url.pathname);
        return Promise.resolve(
          url.pathname === '/a' ? html('', { location: '/b' }, 302) : html(),
        );
      },
    });
    expect(visitadas).toEqual(['/a', '/b']);
    expect(r.urlFinal).toBe('https://8.8.8.8/b');
  });

  it('no sigue una redirección hacia una red privada', async () => {
    const texto = await mensaje(
      descargarPagina('https://8.8.8.8/a', {
        descargador: () =>
          Promise.resolve(
            html('', { location: 'http://127.0.0.1/admin' }, 302),
          ),
      }),
    );
    expect(texto).toContain('locales o de red privada');
  });

  it('corta los bucles de redirecciones', async () => {
    const texto = await mensaje(
      descargarPagina('https://8.8.8.8/a', {
        descargador: () => Promise.resolve(html('', { location: '/a' }, 302)),
      }),
    );
    expect(texto).toContain('redirige demasiadas veces');
  });

  it('explica cuando el sitio exige iniciar sesión', async () => {
    const texto = await mensaje(
      descargarPagina('https://8.8.8.8/', {
        descargador: () => Promise.resolve(html('no', {}, 401)),
      }),
    );
    expect(texto).toContain('código 401');
    expect(texto).toContain('Pegar HTML');
  });

  it('rechaza lo que no es una página HTML', async () => {
    const texto = await mensaje(
      descargarPagina('https://8.8.8.8/', {
        descargador: () =>
          Promise.resolve(
            new Response('{}', {
              headers: { 'content-type': 'application/json' },
            }),
          ),
      }),
    );
    expect(texto).toContain('no devuelve una página HTML');
  });

  it('avisa si la conexión falla', async () => {
    const texto = await mensaje(
      descargarPagina('https://8.8.8.8/', {
        descargador: () => Promise.reject(new Error('ECONNREFUSED')),
      }),
    );
    expect(texto).toContain('No se pudo conectar');
  });

  it('corta las páginas de más de 2 MB y lo indica', async () => {
    const grande = 'a'.repeat(2 * 1024 * 1024 + 10);
    const r = await descargarPagina('https://8.8.8.8/', {
      descargador: () => Promise.resolve(html(grande)),
    });
    expect(r.truncada).toBe(true);
    expect(r.html.length).toBe(2 * 1024 * 1024);
  });
});
