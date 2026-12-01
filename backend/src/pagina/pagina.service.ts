import { Injectable } from '@nestjs/common';
import { analizarHtml } from './analizador';
import { descargarPagina, ErrorPagina, validarUrl } from './descarga';
import {
  abrirSesion,
  capturarSesion,
  cerrarSesion,
  estadoSesion,
  renderizarPagina,
} from './navegador';
import type { EstadoSesion } from './navegador';
import type {
  AnalizarPaginaDto,
  CapturarPantallasDto,
} from './dto/analizar-pagina.dto';
import type { MedidasNavegador, ResultadoAnalisis } from './pagina.types';

export interface AnalisisConAviso extends ResultadoAnalisis {
  /** true si la página superó 2 MB y solo se analizó el inicio. */
  truncada: boolean;
}

const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const DIRECCIONES_LOCALES = ['127.0.0.1', '::1', '::ffff:127.0.0.1'];

/**
 * ¿La petición viene del mismo equipo? Además de la IP de origen se exige un Host local para que una página
 * externa no pueda usar DNS rebinding contra estas rutas. Con ALLOW_PRIVATE_URLS=true se acepta cualquiera.
 */
export function esPeticionLocal(req: {
  headers: Record<string, string | string[] | undefined>;
  socket: { remoteAddress?: string };
}): boolean {
  if (process.env.ALLOW_PRIVATE_URLS === 'true') return true;
  const host = String(req.headers.host ?? '');
  return (
    !req.headers['x-forwarded-for'] &&
    LOCAL.test(host) &&
    DIRECCIONES_LOCALES.includes(req.socket.remoteAddress ?? '')
  );
}

export function exigirLocal(local: boolean): void {
  if (!local) {
    throw new ErrorPagina(
      'Esta opción solo está disponible al usar la aplicación en el mismo equipo (o con ALLOW_PRIVATE_URLS=true).',
      403,
    );
  }
}

@Injectable()
export class PaginaService {
  async analizar(
    dto: AnalizarPaginaDto,
    local: boolean,
  ): Promise<AnalisisConAviso> {
    if ((dto.permitirLocal === true || dto.renderizar === true) && !local)
      exigirLocal(local);
    const pegado = typeof dto.html === 'string' ? dto.html.trim() : '';
    const url = (dto.url ?? '').trim();

    let html: string;
    let urlFinal: string | null;
    let medidas: MedidasNavegador | null = null;
    let truncada = false;

    if (pegado) {
      if (pegado.length < 30 || !/<[a-z][\s\S]*>/i.test(pegado)) {
        throw new ErrorPagina('El texto pegado no parece HTML.', 400, {
          html: 'El texto pegado no parece HTML.',
        });
      }
      html = pegado;
      urlFinal = url || null;
    } else {
      if (!url)
        throw new ErrorPagina(
          'Escribe la dirección de la página o pega su HTML.',
          400,
          { url: 'Escribe la dirección de la página o pega su HTML.' },
        );
      if (dto.renderizar === true) {
        await validarUrl(url, { permitirPrivada: dto.permitirLocal === true });
        const r = await renderizarPagina(url);
        html = r.html;
        urlFinal = r.url;
        medidas = r.medidas;
      } else {
        const p = await descargarPagina(url, {
          permitirPrivada: dto.permitirLocal === true ? true : undefined,
        });
        html = p.html;
        urlFinal = p.urlFinal;
        truncada = p.truncada;
      }
    }
    const resultado = analizarHtml(html, { url: urlFinal, medidas });
    if (truncada)
      resultado.advertencias.push(
        'La página superó 2 MB y se analizó solo el inicio.',
      );
    return { ...resultado, truncada };
  }

  async abrirNavegador(url: string, local: boolean): Promise<EstadoSesion> {
    exigirLocal(local);
    await validarUrl(url.trim(), { permitirPrivada: true });
    return abrirSesion(url.trim());
  }

  async estadoNavegador(local: boolean): Promise<EstadoSesion> {
    exigirLocal(local);
    return estadoSesion();
  }

  async cerrarNavegador(local: boolean): Promise<EstadoSesion> {
    exigirLocal(local);
    await cerrarSesion();
    return { abierta: false };
  }

  /** Recorre la sesión abierta y analiza cada pantalla capturada. */
  async capturar(
    dto: CapturarPantallasDto,
    local: boolean,
  ): Promise<{ pantallas: ResultadoAnalisis[] }> {
    exigirLocal(local);
    const capturas = await capturarSesion({
      maxPantallas: dto.maxPantallas,
      soloActual: dto.soloActual === true,
    });
    return {
      pantallas: capturas.map((c) =>
        analizarHtml(c.html, { url: c.url, medidas: c.medidas }),
      ),
    };
  }
}
