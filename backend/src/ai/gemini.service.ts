import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SYSTEM_PROMPT } from './prompts/system-prompt';
import { SYSTEM_PROMPT_BACKLOG } from './prompts/system-prompt-backlog';
import { SYSTEM_PROMPT_PROPUESTA } from './prompts/system-prompt-propuesta';
import { SYSTEM_PROMPT_RESUMEN } from './prompts/system-prompt-resumen';
import type { AnalizarObservacionDto } from './dto/analizar-observacion.dto';
import type { BacklogHallazgosDto } from './dto/backlog-hallazgos.dto';
import type { PropuestaInterfazDto } from './dto/propuesta-interfaz.dto';
import type { ResumirEvaluacionDto } from './dto/resumir-evaluacion.dto';
import type { AnalisisParcial, BacklogParcial, PropuestaParcial, ResumenParcial } from './ai.types';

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

  async backlog(dto: BacklogHallazgosDto): Promise<BacklogParcial | null> {
    return (await this.ejecutar(this.construirCuerpoBacklog(dto))) as BacklogParcial | null;
  }

  async proponer(dto: PropuestaInterfazDto): Promise<PropuestaParcial | null> {
    return (await this.ejecutar(this.construirCuerpoPropuesta(dto))) as PropuestaParcial | null;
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

  /** Estructura de la pantalla tomada del análisis: menú, encabezados, campos, botones y tablas. */
  private lineasEstructura(dto: PropuestaInterfazDto): string[] {
    const e = dto.estructura;
    if (!e) return [];
    const partes = [
      e.menu?.length ? `menú de navegación: ${e.menu.join(', ')}` : '',
      e.encabezados?.length ? `encabezados: ${e.encabezados.join(' / ')}` : '',
      e.campos?.length ? `campos: ${e.campos.join(', ')}` : '',
      e.botones?.length ? `botones: ${e.botones.join(', ')}` : '',
      ...(e.tablas ?? []).map((t) => `tabla con columnas: ${t.columnas.join(', ')}`),
    ].filter(Boolean);
    return partes.length ? [`Estructura detectada en la pantalla (conserva estos elementos): ${partes.join('; ')}`] : [];
  }

  private construirCuerpoBacklog(dto: BacklogHallazgosDto) {
    const lineas = [
      `Sistema evaluado: ${dto.sistema.nombre}${dto.sistema.url ? ` (${dto.sistema.url})` : ''}`,
      '',
      'Problemas encontrados:',
      ...dto.hallazgos.map(
        (h) =>
          `${h.codigo} | ${h.heuristica} | pantalla: ${h.pantalla || 'sin indicar'} | severidad ${h.severidad}/4 | problema: ${h.problema}${h.evidencia ? ` | evidencia: ${h.evidencia}` : ''}${h.mejora ? ` | mejora sugerida: ${h.mejora}` : ''}`,
      ),
    ];
    return {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT_BACKLOG }] },
      contents: [{ role: 'user', parts: [{ text: lineas.join('\n') }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            historias: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  codigo: { type: 'STRING' },
                  historiaUsuario: { type: 'STRING' },
                  criteriosAceptacion: { type: 'ARRAY', items: { type: 'STRING' } },
                  tareasTecnicas: { type: 'ARRAY', items: { type: 'STRING' } },
                },
                required: ['codigo', 'historiaUsuario', 'criteriosAceptacion', 'tareasTecnicas'],
              },
            },
          },
          required: ['historias'],
        },
      },
    };
  }

  private construirCuerpoPropuesta(dto: PropuestaInterfazDto) {
    const lineas = [
      `Sistema evaluado: ${dto.sistema.nombre}${dto.sistema.url ? ` (${dto.sistema.url})` : ''}`,
      ...(dto.pantalla ? [`PANTALLA A REDISEÑAR (la única): ${dto.pantalla}`] : []),
      ...(dto.descripcionPantalla
        ? [`Cómo es hoy esa pantalla (conserva esta estructura): ${dto.descripcionPantalla}`]
        : []),
      ...this.lineasEstructura(dto),
      '',
      'Hallazgos de la evaluación heurística:',
      ...(dto.hallazgos.length === 0
        ? ['(ninguno)']
        : dto.hallazgos.map(
            (h, i) =>
              `${i + 1}. ${h.heuristica} | pantalla: ${h.pantalla || 'sin indicar'} | severidad ${h.severidad}/4 | problema: ${h.problema}${h.mejora ? ` | mejora sugerida: ${h.mejora}` : ''}`,
          )),
      '',
      'Criterios de accesibilidad con problemas:',
      ...(dto.criterios.length === 0
        ? ['(ninguno)']
        : dto.criterios.map(
            (c, i) => `${i + 1}. ${c.criterio} (${c.estado})${c.mejora ? ` | mejora sugerida: ${c.mejora}` : ''}`,
          )),
      '',
      'Tareas con problemas en la prueba de usabilidad:',
      ...(dto.tareas.length === 0
        ? ['(ninguna)']
        : dto.tareas.map((t, i) => `${i + 1}. ${t.tarea} | resultado: ${t.resultado} | comentario: ${t.comentario}`)),
    ];

    const capturas = dto.capturas ?? [];
    if (capturas.length > 0) {
      lineas.push(
        '',
        `Se adjuntan ${capturas.length} ${capturas.length === 1 ? 'captura' : 'capturas'} de cómo es HOY la pantalla a rediseñar: úsalas como referencia visual (distribución, menú, tablas, colores, tipografía y componentes) y conserva su identidad.`,
      );
    }

    return {
      systemInstruction: { parts: [{ text: SYSTEM_PROMPT_PROPUESTA }] },
      contents: [
        {
          role: 'user',
          parts: [
            { text: lineas.join('\n') },
            ...capturas.map((c) => ({ inlineData: { mimeType: c.mime, data: c.datos } })),
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            resumen: { type: 'STRING' },
            cambios: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                properties: {
                  problema: { type: 'STRING' },
                  cambio: { type: 'STRING' },
                  principio: { type: 'STRING' },
                },
                required: ['problema', 'cambio', 'principio'],
              },
            },
            prototipo: {
              type: 'OBJECT',
              properties: { titulo: { type: 'STRING' }, html: { type: 'STRING' } },
              required: ['titulo', 'html'],
            },
          },
          required: ['resumen', 'cambios', 'prototipo'],
        },
      },
    };
  }
}
