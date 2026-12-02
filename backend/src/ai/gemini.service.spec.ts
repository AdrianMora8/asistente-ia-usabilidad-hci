import type { ConfigService } from '@nestjs/config';
import { GeminiService } from './gemini.service';
import type { AnalizarObservacionDto } from './dto/analizar-observacion.dto';

const dto: AnalizarObservacionDto = {
  participanteId: 'P1',
  tareaId: 'T1',
  resultado: 'no',
  tiempoSegundos: 40,
  numeroErrores: 3,
  comentario: 'No encontró el botón',
};

const analisis = {
  historiaUsuario: 'Como usuario, quiero un botón visible, para guardar rápido.',
  criteriosAceptacion: ['El botón es visible', 'El botón tiene buen contraste'],
  severidad: 'alta',
  prioridad: 'alta',
  recomendacion: 'Destacar el botón principal.',
};

function crearServicio(valores: Record<string, string | undefined>) {
  const config = { get: jest.fn((clave: string) => valores[clave]) } as unknown as ConfigService;
  return new GeminiService(config);
}

function respuestaExitosa(texto: string) {
  return {
    ok: true,
    status: 200,
    json: async () => ({ candidates: [{ content: { parts: [{ text: texto }] } }] }),
  } as unknown as Response;
}

describe('GeminiService', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('devuelve null y no llama a fetch cuando no hay API key', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    const servicio = crearServicio({});
    expect(await servicio.analizar(dto)).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('devuelve null y no llama a fetch cuando la key solo tiene espacios', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch');
    const servicio = crearServicio({ GEMINI_API_KEY: '   ' });
    expect(await servicio.analizar(dto)).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('devuelve el objeto cuando la respuesta es válida', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(respuestaExitosa(JSON.stringify(analisis)));
    const servicio = crearServicio({ GEMINI_API_KEY: 'clave-de-prueba' });
    expect(await servicio.analizar(dto)).toEqual(analisis);
  });

  it('pide tareas técnicas en el esquema de la respuesta y en las instrucciones', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(respuestaExitosa(JSON.stringify(analisis)));
    await crearServicio({ GEMINI_API_KEY: 'clave-de-prueba' }).analizar(dto);
    const cuerpo = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
    const esquema = cuerpo.generationConfig.responseSchema;
    expect(esquema.properties.tareasTecnicas).toEqual({ type: 'ARRAY', items: { type: 'STRING' } });
    expect(esquema.required).toContain('tareasTecnicas');
    expect(cuerpo.systemInstruction.parts[0].text).toContain('"tareasTecnicas"');
  });

  it('pide rediseñar una sola pantalla y conservar su estructura en la propuesta de interfaz', async () => {
    const respuesta = { resumen: 'r', cambios: [], prototipo: { titulo: 't', html: '<p>x</p>' } };
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(respuestaExitosa(JSON.stringify(respuesta)));
    await crearServicio({ GEMINI_API_KEY: 'clave-de-prueba' }).proponer({
      sistema: { nombre: 'Sistema' },
      pantalla: 'Vehículos',
      descripcionPantalla: 'Menú lateral oscuro y una tabla de 13 columnas',
      hallazgos: [{ heuristica: 'H2', problema: 'El ícono no se entiende', severidad: 2 }],
      criterios: [],
      tareas: [],
    });
    const cuerpo = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
    const texto = cuerpo.contents[0].parts[0].text as string;
    expect(texto).toContain('PANTALLA A REDISEÑAR (la única): Vehículos');
    expect(texto).toContain('conserva esta estructura): Menú lateral oscuro y una tabla de 13 columnas');
    expect(cuerpo.systemInstruction.parts[0].text).toContain('UNA SOLA PANTALLA');
  });

  it('adjunta las capturas de la pantalla como imágenes para que la IA las vea', async () => {
    const respuesta = { resumen: 'r', cambios: [], prototipo: { titulo: 't', html: '<p>x</p>' } };
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(respuestaExitosa(JSON.stringify(respuesta)));
    await crearServicio({ GEMINI_API_KEY: 'clave-de-prueba' }).proponer({
      sistema: { nombre: 'Sistema' },
      pantalla: 'Vehículos',
      capturas: [
        { mime: 'image/jpeg', datos: 'AAAA' },
        { mime: 'image/png', datos: 'BBBB' },
      ],
      hallazgos: [{ heuristica: 'H2', problema: 'El ícono no se entiende', severidad: 2 }],
      criterios: [],
      tareas: [],
    });
    const cuerpo = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
    const partes = cuerpo.contents[0].parts as { text?: string; inlineData?: { mimeType: string; data: string } }[];
    expect(partes[0].text).toContain('Se adjuntan 2 capturas');
    expect(partes.slice(1)).toEqual([
      { inlineData: { mimeType: 'image/jpeg', data: 'AAAA' } },
      { inlineData: { mimeType: 'image/png', data: 'BBBB' } },
    ]);
    expect(cuerpo.systemInstruction.parts[0].text).toContain('CAPTURAS');
  });

  it('sin capturas envía solo texto', async () => {
    const respuesta = { resumen: 'r', cambios: [], prototipo: { titulo: 't', html: '<p>x</p>' } };
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue(respuestaExitosa(JSON.stringify(respuesta)));
    await crearServicio({ GEMINI_API_KEY: 'clave-de-prueba' }).proponer({
      sistema: { nombre: 'Sistema' },
      hallazgos: [{ heuristica: 'H2', problema: 'El ícono no se entiende', severidad: 2 }],
      criterios: [],
      tareas: [],
    });
    const cuerpo = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
    expect(cuerpo.contents[0].parts).toHaveLength(1);
  });

  it('usa el modelo por defecto y el configurado', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(respuestaExitosa(JSON.stringify(analisis)));
    await crearServicio({ GEMINI_API_KEY: 'k' }).analizar(dto);
    expect(String(fetchSpy.mock.calls[0][0])).toContain('/models/gemini-flash-latest:generateContent');

    await crearServicio({ GEMINI_API_KEY: 'k', GEMINI_MODEL: 'gemini-3.5-flash' }).analizar(dto);
    expect(String(fetchSpy.mock.calls[1][0])).toContain(
      '/models/gemini-3.5-flash:generateContent',
    );
  });

  it('envía la petición con la forma esperada', async () => {
    const fetchSpy = jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(respuestaExitosa(JSON.stringify(analisis)));
    await crearServicio({ GEMINI_API_KEY: 'clave-de-prueba' }).analizar(dto);

    const opciones = fetchSpy.mock.calls[0][1] as RequestInit;
    expect(opciones.method).toBe('POST');
    expect((opciones.headers as Record<string, string>)['x-goog-api-key']).toBe('clave-de-prueba');

    const cuerpo = JSON.parse(opciones.body as string);
    expect(cuerpo.systemInstruction).toBeDefined();
    expect(cuerpo.contents[0].parts[0].text).toContain('No encontró el botón');
    expect(cuerpo.generationConfig.responseMimeType).toBe('application/json');
  });

  it('parsea texto envuelto en un bloque de código', async () => {
    const texto = '```json\n' + JSON.stringify(analisis) + '\n```';
    jest.spyOn(global, 'fetch').mockResolvedValue(respuestaExitosa(texto));
    const servicio = crearServicio({ GEMINI_API_KEY: 'k' });
    expect(await servicio.analizar(dto)).toEqual(analisis);
  });

  it('devuelve null ante un HTTP 500', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ ok: false, status: 500, json: async () => ({}) } as unknown as Response);
    expect(await crearServicio({ GEMINI_API_KEY: 'k' }).analizar(dto)).toBeNull();
  });

  it('devuelve null ante un payload vacío', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue({ ok: true, status: 200, json: async () => ({}) } as unknown as Response);
    expect(await crearServicio({ GEMINI_API_KEY: 'k' }).analizar(dto)).toBeNull();
  });

  it('devuelve null ante un JSON malformado', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(respuestaExitosa('{no es json'));
    expect(await crearServicio({ GEMINI_API_KEY: 'k' }).analizar(dto)).toBeNull();
  });

  it('devuelve null ante un error de red sin lanzar excepción', async () => {
    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('network'));
    await expect(crearServicio({ GEMINI_API_KEY: 'k' }).analizar(dto)).resolves.toBeNull();
  });

  it('devuelve null cuando el JSON no es un objeto', async () => {
    const servicio = crearServicio({ GEMINI_API_KEY: 'k' });
    jest.spyOn(global, 'fetch').mockResolvedValue(respuestaExitosa('[1,2]'));
    expect(await servicio.analizar(dto)).toBeNull();
    jest.spyOn(global, 'fetch').mockResolvedValue(respuestaExitosa('"hola"'));
    expect(await servicio.analizar(dto)).toBeNull();
  });
});
