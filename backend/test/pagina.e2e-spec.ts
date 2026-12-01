import { Test } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

const LOGIN =
  '<html><head><title>Acceso</title></head><body><form><input type="password" placeholder="Clave"><button>Entrar</button></form></body></html>';

describe('PaginaController (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    process.env.GEMINI_API_KEY = '';
    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = modulo.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('POST /pagina/analizar con HTML pegado devuelve hallazgos, criterios y la instantánea', async () => {
    const res = await request(app.getHttpServer())
      .post('/pagina/analizar')
      .send({ html: LOGIN, url: 'https://sitio.com/login' })
      .expect(200);
    expect(res.body.tipoPagina).toBe('login');
    expect(res.body.url).toBe('https://sitio.com/login');
    expect(res.body.hallazgos.length).toBeGreaterThan(0);
    expect(res.body.criterios.length).toBe(17);
    expect(res.body.instantanea.botones).toEqual(['Entrar']);
    expect(res.body.tareasSugeridas.length).toBe(3);
    expect(res.body.medido).toBe(false);
  });

  it('rechaza campos que no existen en el contrato', async () => {
    await request(app.getHttpServer())
      .post('/pagina/analizar')
      .send({ html: LOGIN, otro: 1 })
      .expect(400);
  });

  it('responde 400 con un mensaje legible cuando no hay dirección ni HTML', async () => {
    const res = await request(app.getHttpServer())
      .post('/pagina/analizar')
      .send({})
      .expect(400);
    expect(res.body.message).toContain('Escribe la dirección');
  });

  it('rechaza una dirección privada con el campo que falló', async () => {
    const res = await request(app.getHttpServer())
      .post('/pagina/analizar')
      .send({ url: 'http://10.0.0.5/admin' })
      .expect(400);
    expect(res.body.campos.url).toBeDefined();
  });

  it('el modo navegador responde 403 si la petición no viene del mismo equipo', async () => {
    const res = await request(app.getHttpServer())
      .get('/pagina/navegador/estado')
      .set('Host', 'servidor.com')
      .expect(403);
    expect(res.body.message).toContain('mismo equipo');
  });

  it('el estado del navegador funciona desde el mismo equipo', async () => {
    const res = await request(app.getHttpServer())
      .get('/pagina/navegador/estado')
      .set('Host', 'localhost:3000')
      .expect(200);
    expect(res.body).toEqual({ abierta: false });
  });

  it('POST /ai/backlog-hallazgos devuelve una historia por hallazgo', async () => {
    const res = await request(app.getHttpServer())
      .post('/ai/backlog-hallazgos')
      .send({
        sistema: { nombre: 'Taller' },
        hallazgos: [
          {
            codigo: 'H-01',
            heuristica: 'H3 · Control',
            problema: 'No hay recuperación',
            severidad: 3,
          },
          {
            codigo: 'H-02',
            heuristica: 'H10 · Ayuda',
            problema: 'Sin ayuda',
            severidad: 2,
          },
        ],
      })
      .expect(200);
    expect(res.body.historias).toHaveLength(2);
    expect(res.body.historias[0]).toMatchObject({
      codigo: 'H-01',
      prioridad: 'alta',
    });
  });

  it('POST /ai/backlog-hallazgos rechaza una lista vacía', async () => {
    await request(app.getHttpServer())
      .post('/ai/backlog-hallazgos')
      .send({ sistema: { nombre: 'Taller' }, hallazgos: [] })
      .expect(400);
  });
});
