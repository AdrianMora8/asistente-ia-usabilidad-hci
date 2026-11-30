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
});
