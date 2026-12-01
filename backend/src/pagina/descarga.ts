import { HttpException } from '@nestjs/common';
import dns from 'node:dns/promises';
import net from 'node:net';
import type { PaginaDescargada } from './pagina.types';

const MAX_BYTES = 2 * 1024 * 1024;
const MAX_REDIRECCIONES = 4;
const ESPERA_MS = 12000;

/** Error del análisis con un mensaje legible para la persona y, si aplica, el campo que lo causó. */
export class ErrorPagina extends HttpException {
  constructor(mensaje: string, estado = 400, campos?: Record<string, string>) {
    super({ message: mensaje, campos }, estado);
  }
}

function esIpPrivada(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    );
  }
  const x = ip.toLowerCase();
  return (
    x === '::1' ||
    x === '::' ||
    x.startsWith('fc') ||
    x.startsWith('fd') ||
    x.startsWith('fe80') ||
    x.startsWith('::ffff:')
  );
}

/** Comprueba protocolo, credenciales en la URL y (salvo permitirPrivada) que no apunte a una red local o privada. */
export async function validarUrl(
  cruda: string | URL,
  opciones: { permitirPrivada?: boolean } = {},
): Promise<URL> {
  const permitirPrivada =
    opciones.permitirPrivada ?? process.env.ALLOW_PRIVATE_URLS === 'true';
  let url: URL;
  try {
    url = cruda instanceof URL ? cruda : new URL(cruda);
  } catch {
    throw new ErrorPagina(
      'La dirección no es válida. Escribe una URL completa, por ejemplo https://ejemplo.com/login.',
      400,
      { url: 'URL no válida.' },
    );
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new ErrorPagina('Solo se aceptan direcciones http o https.', 400, {
      url: 'Usa http o https.',
    });
  }
  if (url.username || url.password) {
    throw new ErrorPagina(
      'La dirección no debe incluir usuario ni contraseña.',
      400,
      { url: 'Quita las credenciales de la URL.' },
    );
  }
  if (!permitirPrivada) {
    const host = url.hostname.replace(/^\[|\]$/g, '');
    const direcciones = net.isIP(host)
      ? [{ address: host }]
      : await dns.lookup(host, { all: true }).catch(() => {
          throw new ErrorPagina(
            'No se pudo resolver el nombre del sitio. Revisa la dirección.',
            502,
          );
        });
    if (
      host === 'localhost' ||
      direcciones.some((d) => esIpPrivada(d.address))
    ) {
      throw new ErrorPagina(
        'Por seguridad no se analizan direcciones locales o de red privada.',
        400,
        { url: 'Dirección no permitida.' },
      );
    }
  }
  return url;
}

type Descargador = (url: URL, init: RequestInit) => Promise<Response>;

/** Descarga el HTML de una página pública; cada redirección se vuelve a validar. */
export async function descargarPagina(
  cruda: string,
  opciones: { permitirPrivada?: boolean; descargador?: Descargador } = {},
): Promise<PaginaDescargada> {
  const { permitirPrivada, descargador = (u, init) => fetch(u, init) } =
    opciones;
  let url = await validarUrl(cruda, { permitirPrivada });
  for (let salto = 0; salto < MAX_REDIRECCIONES; salto++) {
    const control = new AbortController();
    const temporizador = setTimeout(() => control.abort(), ESPERA_MS);
    let respuesta: Response;
    try {
      respuesta = await descargador(url, {
        redirect: 'manual',
        signal: control.signal,
        headers: {
          'user-agent': 'AsistenteUsabilidad/1.0 (analisis de accesibilidad)',
          accept: 'text/html,application/xhtml+xml',
        },
      });
    } catch (e) {
      const agotado = e instanceof Error && e.name === 'AbortError';
      throw new ErrorPagina(
        agotado
          ? 'El sitio tardó demasiado en responder (12 s).'
          : 'No se pudo conectar con el sitio. Verifica la dirección y tu conexión.',
        502,
      );
    } finally {
      clearTimeout(temporizador);
    }
    const destino = respuesta.headers.get('location');
    if (respuesta.status >= 300 && respuesta.status < 400 && destino) {
      url = await validarUrl(new URL(destino, url), { permitirPrivada });
      continue;
    }
    if (!respuesta.ok) {
      throw new ErrorPagina(
        `El sitio respondió con el código ${respuesta.status}. Si la página exige iniciar sesión, copia su HTML y pégalo en la opción «Pegar HTML».`,
        502,
      );
    }
    const tipo = respuesta.headers.get('content-type') || '';
    if (!/html|xml/i.test(tipo)) {
      throw new ErrorPagina('La dirección no devuelve una página HTML.', 422, {
        url: 'No es una página HTML.',
      });
    }
    const bytes = Buffer.from(await respuesta.arrayBuffer());
    return {
      html: bytes.subarray(0, MAX_BYTES).toString('utf8'),
      urlFinal: url.toString(),
      truncada: bytes.length > MAX_BYTES,
    };
  }
  throw new ErrorPagina('El sitio redirige demasiadas veces.', 502);
}
