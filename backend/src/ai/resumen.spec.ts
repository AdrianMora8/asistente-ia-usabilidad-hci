import type { ConfigService } from '@nestjs/config';
import { AiService } from './ai.service';
import { GeminiService } from './gemini.service';
import { sintetizarResumen } from './resumen-synthesizer';
import type { GeminiService as GeminiServiceTipo } from './gemini.service';
import type { ObservacionResumenDto, ResumirEvaluacionDto } from './dto/resumir-evaluacion.dto';

function obs(extra: Partial<ObservacionResumenDto> = {}): ObservacionResumenDto {
  return {
    participanteId: 'P1',
    tareaId: 'T1',
    resultado: 'si',
    tiempoSegundos: 10,
    numeroErrores: 0,
    comentario: 'Todo bien',
    ...extra,
  };
}

const dto = (...observaciones: ObservacionResumenDto[]): ResumirEvaluacionDto => ({ observaciones });

const CASO: ResumirEvaluacionDto = dto(
  obs({ participanteId: 'P1', comentario: 'No encontró el botón', resultado: 'no', tiempoSegundos: 60, numeroErrores: 3, satisfaccion: 1 }),
  obs({ participanteId: 'P2', comentario: 'No vio el botón de descargar', resultado: 'con_ayuda', tiempoSegundos: 30, numeroErrores: 2, satisfaccion: 3 }),
  obs({ participanteId: 'P2', tareaId: 'T2', comentario: 'Todo claro', resultado: 'si', tiempoSegundos: 12, numeroErrores: 0, satisfaccion: 5 }),
);

describe('sintetizarResumen (modo simulado)', () => {
  it('resume los datos reales de las observaciones', () => {
    const r = sintetizarResumen(CASO);
    expect(r.origen).toBe('mock');
    expect(r.resumen).toContain('3 observaciones de 2 participantes');
    expect(r.resumen).toContain('tasa de éxito fue de 33 %');
    expect(r.resumen).toContain('tiempo promedio de 34 s');
    expect(r.resumen).toContain('5 errores');
    expect(r.resumen).toContain('satisfacción promedio de 3 sobre 5');
  });

  it('agrupa por categoría y pone primero la que más fricción tiene', () => {
    const r = sintetizarResumen(CASO);
    expect(r.categorias[0]).toEqual({ nombre: 'Botones y acciones', cantidad: 2 });
    expect(r.categorias).toContainEqual({ nombre: 'Interfaz general', cantidad: 1 });
    expect(r.prioridades[0]).toContain('«Botones y acciones»');
    expect(r.prioridades[0]).toContain('2 tareas sin éxito');
    expect(r.recomendaciones[0]).toContain('botón principal');
  });

  it('las cantidades por categoría suman el total de observaciones', () => {
    const r = sintetizarResumen(CASO);
    expect(r.categorias.reduce((suma, c) => suma + c.cantidad, 0)).toBe(3);
  });

  it('usa el singular y avisa cuando hay pocas observaciones', () => {
    const r = sintetizarResumen(dto(obs({ numeroErrores: 1 })));
    expect(r.resumen).toContain('1 observación de 1 participante');
    expect(r.resumen).toContain('1 error');
    expect(r.resumen).toContain('solo orientativas');
  });

  it('omite la satisfacción si ninguna observación la trae', () => {
    expect(sintetizarResumen(dto(obs(), obs())).resumen).not.toContain('satisfacción');
  });

  it('es determinista y no modifica la entrada', () => {
    const copia = JSON.parse(JSON.stringify(CASO)) as ResumirEvaluacionDto;
    expect(sintetizarResumen(CASO)).toEqual(sintetizarResumen(CASO));
    expect(CASO).toEqual(copia);
  });
});

function servicio(respuesta: unknown) {
  const gemini = { resumir: jest.fn().mockResolvedValue(respuesta) };
  return new AiService(gemini as unknown as GeminiServiceTipo);
}

const completo = {
  resumen: 'Dos de tres tareas fallaron por el botón de descarga.',
  categorias: [{ nombre: 'Botones y acciones', cantidad: 2 }],
  prioridades: ['Hacer visible el botón de descarga'],
  recomendaciones: ['Mover el botón a la cabecera'],
};

describe('AiService.resumir', () => {
  it('usa el modo simulado cuando Gemini no responde', async () => {
    expect(await servicio(null).resumir(CASO)).toEqual(sintetizarResumen(CASO));
  });

  it('usa los datos de Gemini cuando son válidos', async () => {
    expect(await servicio(completo).resumir(CASO)).toEqual({ origen: 'gemini', ...completo });
  });

  it('rellena los campos inválidos o ausentes desde el modo simulado', async () => {
    const base = sintetizarResumen(CASO);
    const r = await servicio({
      resumen: '   ',
      categorias: [{ nombre: '', cantidad: 2 }, { nombre: 'X', cantidad: -1 }, { nombre: 'Y', cantidad: 1.5 }, 'texto'],
      prioridades: 'no es lista',
      recomendaciones: ['Una recomendación'],
    }).resumir(CASO);
    expect(r.origen).toBe('gemini');
    expect(r.resumen).toBe(base.resumen);
    expect(r.categorias).toEqual(base.categorias);
    expect(r.prioridades).toEqual(base.prioridades);
    expect(r.recomendaciones).toEqual(['Una recomendación']);
  });

  it('limita categorías y listas', async () => {
    const muchas = Array.from({ length: 12 }, (_, i) => ({ nombre: `C${i}`, cantidad: 1 }));
    const textos = ['1', '2', '3', '4', '5', '6', '7'];
    const r = await servicio({ ...completo, categorias: muchas, prioridades: textos }).resumir(CASO);
    expect(r.categorias).toHaveLength(8);
    expect(r.prioridades).toHaveLength(5);
  });

  it('usa el modo simulado si Gemini devuelve un objeto vacío', async () => {
    expect((await servicio({}).resumir(CASO)).origen).toBe('mock');
  });
});

describe('GeminiService.resumir', () => {
  afterEach(() => jest.restoreAllMocks());

  function crear(valores: Record<string, string | undefined>) {
    const config = { get: jest.fn((clave: string) => valores[clave]) } as unknown as ConfigService;
    return new GeminiService(config);
  }

  it('devuelve null y no llama a fetch sin clave', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    expect(await crear({}).resumir(CASO)).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('envía todas las observaciones y pide el esquema del resumen', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(completo) }] } }] }),
    } as unknown as Response);
    const r = await crear({ GEMINI_API_KEY: 'clave-de-prueba' }).resumir(CASO);
    expect(r).toEqual(completo);

    const cuerpo = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
    const texto: string = cuerpo.contents[0].parts[0].text;
    expect(texto.split('\n')).toHaveLength(3);
    expect(texto).toContain('Participante P1, tarea T1');
    expect(texto).toContain('comentario: No encontró el botón');
    expect(cuerpo.systemInstruction.parts[0].text).toContain('"categorias"');
    expect(cuerpo.generationConfig.responseSchema.required).toEqual(['resumen', 'categorias', 'prioridades', 'recomendaciones']);
  });

  it('devuelve null si la respuesta no es JSON válido', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: 'no es json' }] } }] }),
    } as unknown as Response);
    expect(await crear({ GEMINI_API_KEY: 'clave-de-prueba' }).resumir(CASO)).toBeNull();
  });
});
