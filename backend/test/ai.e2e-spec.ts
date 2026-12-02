import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

const valido = {
  participanteId: 'P1',
  tareaId: 'T1',
  resultado: 'con_ayuda',
  tiempoSegundos: 35,
  numeroErrores: 2,
  comentario: 'No encontró el filtro',
};

describe('AiController (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.GEMINI_API_KEY = '';
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health responde 200', async () => {
    const res = await request(app.getHttpServer()).get('/health').expect(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('POST válido responde 200 con el contrato completo', async () => {
    const res = await request(app.getHttpServer())
      .post('/ai/analizar-observacion')
      .send(valido)
      .expect(200);
    expect(res.body.origen).toBe('mock');
    expect(Object.keys(res.body).sort()).toEqual(
      [
        'criteriosAceptacion',
        'historiaUsuario',
        'origen',
        'prioridad',
        'recomendacion',
        'severidad',
        'tareasTecnicas',
      ],
    );
  });

  it('rechaza un body sin comentario', () => {
    const { comentario, ...sinComentario } = valido;
    void comentario;
    return request(app.getHttpServer()).post('/ai/analizar-observacion').send(sinComentario).expect(400);
  });

  it('rechaza un resultado inválido', () =>
    request(app.getHttpServer()).post('/ai/analizar-observacion').send({ ...valido, resultado: 'quizas' }).expect(400));

  it('rechaza propiedades desconocidas', () =>
    request(app.getHttpServer()).post('/ai/analizar-observacion').send({ ...valido, extra: 1 }).expect(400));

  it('rechaza tiempoSegundos negativo', () =>
    request(app.getHttpServer()).post('/ai/analizar-observacion').send({ ...valido, tiempoSegundos: -5 }).expect(400));

  it('rechaza numeroErrores decimal', () =>
    request(app.getHttpServer()).post('/ai/analizar-observacion').send({ ...valido, numeroErrores: 1.5 }).expect(400));

  it('acepta una satisfacción entre 1 y 5', () =>
    request(app.getHttpServer()).post('/ai/analizar-observacion').send({ ...valido, satisfaccion: 4 }).expect(200));

  it('rechaza una satisfacción fuera de rango o decimal', async () => {
    for (const satisfaccion of [0, 6, 2.5]) {
      await request(app.getHttpServer()).post('/ai/analizar-observacion').send({ ...valido, satisfaccion }).expect(400);
    }
  });

  it('el comentario sobre el filtro produce una historia sobre filtros', async () => {
    const res = await request(app.getHttpServer())
      .post('/ai/analizar-observacion')
      .send(valido)
      .expect(200);
    expect(res.body.historiaUsuario).toContain('filtro');
  });

  describe('POST /ai/resumen-evaluacion', () => {
    const post = (cuerpo: unknown) => request(app.getHttpServer()).post('/ai/resumen-evaluacion').send(cuerpo as object);

    it('responde 200 con el resumen, las categorías, las prioridades y las recomendaciones', async () => {
      const res = await post({ observaciones: [valido, { ...valido, participanteId: 'P2', satisfaccion: 4 }] }).expect(200);
      expect(res.body.origen).toBe('mock');
      expect(Object.keys(res.body).sort()).toEqual(['categorias', 'origen', 'prioridades', 'recomendaciones', 'resumen']);
      expect(res.body.resumen).toContain('2 observaciones de 2 participantes');
      expect(res.body.categorias[0]).toEqual({ nombre: 'Filtros y búsqueda', cantidad: 2 });
    });

    it('rechaza una lista vacía o ausente', async () => {
      await post({ observaciones: [] }).expect(400);
      await post({}).expect(400);
    });

    it('rechaza más de 50 observaciones', () => post({ observaciones: Array(51).fill(valido) }).expect(400));

    it('valida cada observación', async () => {
      await post({ observaciones: [{ ...valido, resultado: 'tal vez' }] }).expect(400);
      await post({ observaciones: [{ ...valido, comentario: undefined }] }).expect(400);
      await post({ observaciones: [{ ...valido, extra: 1 }] }).expect(400);
    });

    it('rechaza propiedades desconocidas en el cuerpo', () => post({ observaciones: [valido], otra: true }).expect(400));
  });

  describe('POST /ai/propuesta-interfaz', () => {
    const post = (cuerpo: unknown) => request(app.getHttpServer()).post('/ai/propuesta-interfaz').send(cuerpo as object);
    const hallazgo = { heuristica: 'H1 · Visibilidad', problema: 'No hay mensaje al iniciar sesión', severidad: 3 };
    const valida = { sistema: { nombre: 'Sistema de prueba' }, hallazgos: [hallazgo], criterios: [], tareas: [] };

    it('responde 200 con el resumen, los cambios y un prototipo limpio', async () => {
      const res = await post(valida).expect(200);
      expect(res.body.origen).toBe('mock');
      expect(Object.keys(res.body).sort()).toEqual(['cambios', 'origen', 'prototipo', 'resumen']);
      expect(res.body.prototipo.html).toContain('<label for="correo">');
      expect(res.body.prototipo.html).not.toMatch(/<script|onclick/i);
      expect(res.body.cambios[0].principio).toContain('Nielsen H1');
    });

    it('acepta la pantalla a rediseñar y su descripción, y rechaza textos demasiado largos', async () => {
      await post({ ...valida, pantalla: 'Vehículos', descripcionPantalla: 'Menú lateral y tabla de vehículos' }).expect(200);
      await post({ ...valida, pantalla: 'x'.repeat(101) }).expect(400);
      await post({ ...valida, descripcionPantalla: 'x'.repeat(601) }).expect(400);
    });

    it('acepta hasta 3 capturas en base64 y rechaza formatos, textos y cantidades inválidos', async () => {
      const captura = { mime: 'image/jpeg', datos: 'AAAA' };
      await post({ ...valida, capturas: [captura, captura, captura] }).expect(200);
      await post({ ...valida, capturas: [captura, captura, captura, captura] }).expect(400);
      await post({ ...valida, capturas: [{ mime: 'image/gif', datos: 'AAAA' }] }).expect(400);
      await post({ ...valida, capturas: [{ mime: 'image/png', datos: 'no es base64 <script>' }] }).expect(400);
    });

    it('rechaza una petición sin nada que atender', () => post({ ...valida, hallazgos: [] }).expect(400));

    it('valida el sistema y cada hallazgo', async () => {
      await post({ ...valida, sistema: {} }).expect(400);
      await post({ ...valida, hallazgos: [{ ...hallazgo, severidad: 9 }] }).expect(400);
      await post({ ...valida, hallazgos: [{ ...hallazgo, problema: 'x' }] }).expect(400);
      await post({ ...valida, criterios: [{ criterio: 'C', estado: 'cumple' }] }).expect(400);
      await post({ ...valida, extra: true }).expect(400);
    });

    it('rechaza demasiados hallazgos', () => post({ ...valida, hallazgos: Array(41).fill(hallazgo) }).expect(400));
  });
});

