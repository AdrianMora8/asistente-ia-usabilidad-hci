import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SYSTEM_PROMPT } from './prompts/system-prompt';
import { SYSTEM_PROMPT_RESUMEN } from './prompts/system-prompt-resumen';
import type { AnalizarObservacionDto } from './dto/analizar-observacion.dto';
import type { ResumirEvaluacionDto } from './dto/resumir-evaluacion.dto';
import type { AnalisisParcial, ResumenParcial } from './ai.types';

const TIMEOUT_MS = 25000;
const NIVELES = ['alta', 'media', 'baja'];
const MODELOS_RESPALDO = ['gemini-flash-lite-latest', 'gemini-3.5-flash-lite'];

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);

  constructor(private readonly config: ConfigService) {}

  async analizar(dto: AnalizarObservacionDto): Promise<AnalisisParcial | null> {
    return (await this.ejecutar(this.construirCuerpo(dto))) as AnalisisParcial | null;
  }

  async resumir(dto: ResumirEvaluacionDto): Promise<ResumenParcial | null> {
    return (await this.ejecutar(this.construirCuerpoResumen(dto))) as ResumenParcial | null;
  }

  private async ejecutar(cuerpo: object): Promise<Record<string, unknown> | null> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey || apiKey.trim() === '') return null;

    const modeloPrincipal = this.config.get<string>('GEMINI_MODEL') || 'gemini-flash-latest';
    const modelos = [modeloPrincipal, ...MODELOS_RESPALDO.filter((m) => m !== modeloPrincipal)];

    for (const modelo of modelos) {
      const resultado = await this.llamarModelo(modelo, apiKey, cuerpo);
      if (resultado) return resultado;
    }
    return null;
  }

  private async llamarModelo(
    modelo: string,
    apiKey: string,
    cuerpo: object,
  ): Promise<Record<string, unknown> | null> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`;

    try {
      const respuesta = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });

      if (!respuesta.ok) {
        this.logger.warn(`Gemini (${modelo}) respondió HTTP ${respuesta.status}`);
        return null;
      }

      const datos = await respuesta.json();
      const texto: unknown = datos?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof texto !== 'string' || texto.trim() === '') {
        this.logger.warn(`Gemini (${modelo}) devolvió una respuesta vacía`);
        return null;
      }
      return this.parsear(texto, modelo);
    } catch (error) {
      this.logger.warn(`Fallo al llamar a Gemini (${modelo}): ${(error as Error).message}`);
      return null;
    }
  }

  private parsear(texto: string, modelo: string): Record<string, unknown> | null {
    const limpio = texto
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '');
    try {
      const valor: unknown = JSON.parse(limpio);
      if (valor === null || typeof valor !== 'object' || Array.isArray(valor)) {
        this.logger.warn(`Gemini (${modelo}) devolvió un JSON que no es un objeto`);
        return null;
      }
      return valor as Record<string, unknown>;
    } catch {
      this.logger.warn(`Gemini (${modelo}) devolvió un JSON malformado`);
      return null;
    }
  }

  private construirCuerpo(dto: AnalizarObservacionDto) {
    const observacion = [
      `Participante: ${dto.participanteId}${dto.perfilParticipante ? ` (${dto.perfilParticipante})` : ''}`,
      `Tarea: ${dto.tareaId}${dto.tareaDescripcion ? ` — ${dto.tareaDescripcion}` : ''}`,
      `Resultado: ${dto.resultado}`,
      `Tiempo: ${dto.tiempoSegundos} segundos`,
      `Errores: ${dto.numeroErrores}`,
      dto.satisfaccion !== undefined
        ? `Satisfacción del participante: ${dto.satisfaccion} de 5`
        : null,
      `Comentario del evaluador: ${dto.comentario}`,
      dto.problemaDetectado ? `Problema detectado: ${dto.problemaDetectado}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    return {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: observacion }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            historiaUsuario: { type: 'STRING' },
            criteriosAceptacion: { type: 'ARRAY', items: { type: 'STRING' } },
            tareasTecnicas: { type: 'ARRAY', items: { type: 'STRING' } },
            severidad: { type: 'STRING', enum: NIVELES },
            prioridad: { type: 'STRING', enum: NIVELES },
            recomendacion: { type: 'STRING' },
          },
          required: [
            'historiaUsuario',
            'criteriosAceptacion',
            'tareasTecnicas',
            'severidad',
            'prioridad',
            'recomendacion',
          ],
        },
      },
    };
  }

  private construirCuerpoResumen(dto: ResumirEvaluacionDto) {
    const lineas = dto.observaciones.map((o, i) =>
      [
        `${i + 1}. Participante ${o.participanteId}, tarea ${o.tareaId}${o.tareaDescripcion ? ` (${o.tareaDescripcion})` : ''}`,
        `resultado: ${o.resultado}`,
        `tiempo: ${o.tiempoSegundos} s`,
        `errores: ${o.numeroErrores}`,
        o.satisfaccion !== undefined ? `satisfacción: ${o.satisfaccion}/5` : null,
        o.severidad ? `severidad: ${o.severidad}` : null,
        `comentario: ${o.comentario}`,
        o.problemaDetectado ? `problema: ${o.problemaDetectado}` : null,
      ]
        .filter(Boolean)
        .join(' | '),
    );

    return {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT_RESUMEN }] },
      contents: [{ role: 'user', parts: [{ text: lineas.join('\n') }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            resumen: { type: 'STRING' },
            categorias: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: { nombre: { type: 'STRING' }, cantidad: { type: 'INTEGER' } },
                required: ['nombre', 'cantidad'],
              },
            },
            prioridades: { type: 'ARRAY', items: { type: 'STRING' } },
            recomendaciones: { type: 'ARRAY', items: { type: 'STRING' } },
          },
          required: ['resumen', 'categorias', 'prioridades', 'recomendaciones'],
        },
      },
    };
  }
}
