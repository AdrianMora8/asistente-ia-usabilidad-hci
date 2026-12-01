import { ErrorPagina } from './descarga';
import { esPeticionLocal, PaginaService } from './pagina.service';

const peticion = (
  host: string,
  ip: string,
  extra: Record<string, string> = {},
) => ({
  headers: { host, ...extra },
  socket: { remoteAddress: ip },
});

describe('esPeticionLocal', () => {
  const previo = process.env.ALLOW_PRIVATE_URLS;
  afterEach(() => {
    if (previo === undefined) delete process.env.ALLOW_PRIVATE_URLS;
    else process.env.ALLOW_PRIVATE_URLS = previo;
  });

  it('acepta el mismo equipo', () => {
    expect(esPeticionLocal(peticion('localhost:3000', '127.0.0.1'))).toBe(true);
    expect(esPeticionLocal(peticion('127.0.0.1:3000', '::1'))).toBe(true);
    expect(
      esPeticionLocal(peticion('localhost:3000', '::ffff:127.0.0.1')),
    ).toBe(true);
  });

  it('rechaza una IP remota aunque el Host diga localhost', () => {
    expect(esPeticionLocal(peticion('localhost:3000', '203.0.113.9'))).toBe(
      false,
    );
  });

  it('rechaza un Host externo aunque la IP sea local (DNS rebinding)', () => {
    expect(esPeticionLocal(peticion('atacante.com', '127.0.0.1'))).toBe(false);
  });

  it('rechaza las peticiones que pasan por un proxy', () => {
    expect(
      esPeticionLocal(
        peticion('localhost:3000', '127.0.0.1', {
          'x-forwarded-for': '203.0.113.9',
        }),
      ),
    ).toBe(false);
  });

  it('ALLOW_PRIVATE_URLS=true lo permite todo', () => {
    process.env.ALLOW_PRIVATE_URLS = 'true';
    expect(esPeticionLocal(peticion('servidor.com', '203.0.113.9'))).toBe(true);
  });
});

describe('PaginaService', () => {
  const servicio = new PaginaService();
  const estado = async (promesa: Promise<unknown>) => {
    try {
      await promesa;
    } catch (e) {
      return e instanceof ErrorPagina ? e.getStatus() : -1;
    }
    return 0;
  };

  it('analiza el HTML pegado sin tocar la red', async () => {
    const r = await servicio.analizar(
      {
        html: '<html><body><form><input type="password"></form></body></html>',
        url: 'https://sitio.com/login',
      },
      false,
    );
    expect(r.tipoPagina).toBe('login');
    expect(r.url).toBe('https://sitio.com/login');
    expect(r.truncada).toBe(false);
  });

  it('exige una dirección o un HTML', async () => {
    expect(await estado(servicio.analizar({}, true))).toBe(400);
  });

  it('rechaza un texto pegado que no es HTML', async () => {
    expect(
      await estado(
        servicio.analizar(
          { html: 'solo texto sin etiquetas pero largo para pasar el mínimo' },
          true,
        ),
      ),
    ).toBe(400);
  });

  it('rechaza una dirección local si la petición no viene del mismo equipo', async () => {
    expect(
      await estado(
        servicio.analizar(
          { url: 'http://localhost:5173', permitirLocal: true },
          false,
        ),
      ),
    ).toBe(403);
  });

  it('rechaza renderizar con navegador si la petición no viene del mismo equipo', async () => {
    expect(
      await estado(
        servicio.analizar({ url: 'https://8.8.8.8', renderizar: true }, false),
      ),
    ).toBe(403);
  });

  it('rechaza una dirección local aunque no se pida permitirla', async () => {
    expect(
      await estado(servicio.analizar({ url: 'http://127.0.0.1:5173' }, true)),
    ).toBe(400);
  });

  it('el modo navegador solo funciona desde el mismo equipo', async () => {
    expect(
      await estado(servicio.abrirNavegador('https://sitio.com/login', false)),
    ).toBe(403);
    expect(await estado(servicio.estadoNavegador(false))).toBe(403);
    expect(await estado(servicio.cerrarNavegador(false))).toBe(403);
    expect(await estado(servicio.capturar({}, false))).toBe(403);
  });

  it('pide abrir el navegador antes de capturar', async () => {
    expect(await estado(servicio.capturar({}, true))).toBe(409);
  });

  it('reporta que no hay ventana abierta', async () => {
    expect(await servicio.estadoNavegador(true)).toEqual({ abierta: false });
  });
});
