import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AiService } from './ai.service';
import { prioridadDe, sintetizarBacklog } from './backlog-synthesizer';
import { BacklogHallazgosDto } from './dto/backlog-hallazgos.dto';
import type { GeminiService } from './gemini.service';

const DTO: BacklogHallazgosDto = {
  sistema: { nombre: 'Taller Demo', url: 'https://taller.test/login' },
  hallazgos: [
    {
      codigo: 'H-01',
      heuristica: 'H10 · Ayuda y documentación',
      pantalla: '/login',
      problema: 'No se indica cómo obtener una cuenta',
      severidad: 2,
      mejora: 'Añadir un texto «¿No tienes cuenta?» con un contacto',
    },
    {
      codigo: 'H-02',
      heuristica: 'H3 · Control y libertad del usuario',
      pantalla: '/login',
      problema: 'No existe recuperación de contraseña',
      severidad: 4,
      mejora: 'Agregar el enlace «¿Olvidaste tu contraseña?»',
    },
    {
      codigo: 'H-03',
      heuristica: 'Recorrido cognitivo',
      problema: 'El usuario no ve el botón',
      severidad: 1,
    },
  ],
};

describe('sintetizarBacklog', () => {
  const r = sintetizarBacklog(DTO);

  it('genera una historia por hallazgo, de la más grave a la menos grave', () => {
    expect(r.origen).toBe('mock');
    expect(r.historias.map((h) => h.codigo)).toEqual(['H-02', 'H-01', 'H-03']);
  });

  it('redacta la historia con el sistema, la pantalla y la necesidad de la heurística', () => {
    const h = r.historias[0];
    expect(h.historiaUsuario).toContain(
      'Como persona que usa «Taller Demo» en la pantalla /login',
    );
    expect(h.historiaUsuario).toContain(
      'poder cancelar, volver atrás y recuperar mi acceso',
    );
    expect(h.historiaUsuario).toContain('No existe recuperación de contraseña');
  });

  it('los criterios son comprobables y las tareas usan la mejora sugerida', () => {
    const h = r.historias[0];
    expect(h.criteriosAceptacion[0]).toContain('Agregar el enlace');
    expect(h.criteriosAceptacion.join(' ')).toContain('ya no aparece');
    expect(h.tareasTecnicas[0]).toBe(
      'Implementar: Agregar el enlace «¿Olvidaste tu contraseña?»',
    );
  });

  it('sin mejora sugerida redacta una propia y no falla con heurísticas sin número', () => {
    const h = r.historias[2];
    expect(h.criteriosAceptacion[0]).toContain('Se corrige el problema');
    expect(h.historiaUsuario).toContain('completar mis tareas sin obstáculos');
  });

  it('no inventa participantes, tiempos ni resultados de pruebas', () => {
    const texto = JSON.stringify(r).toLowerCase();
    expect(texto).not.toMatch(/participante|segundos|porcentaje/);
  });

  it('la prioridad sale de la severidad', () => {
    expect(r.historias.map((h) => h.prioridad)).toEqual([
      'alta',
      'media',
      'baja',
    ]);
    expect([
      prioridadDe(4),
      prioridadDe(3),
      prioridadDe(2),
      prioridadDe(1),
    ]).toEqual(['alta', 'alta', 'media', 'baja']);
  });
});

describe('AiService.generarBacklog', () => {
  const crear = (respuesta: unknown) =>
    new AiService({
      backlog: jest.fn().mockResolvedValue(respuesta),
    } as unknown as GeminiService);

  it('sin respuesta de Gemini usa la plantilla', async () => {
    expect((await crear(null).generarBacklog(DTO)).origen).toBe('mock');
  });

  it('usa lo que Gemini redacta y completa lo que falta', async () => {
    const r = await crear({
      historias: [
        {
          codigo: 'H-02',
          historiaUsuario:
            'Como cliente, quiero recuperar mi clave, para no perder el acceso.',
          criteriosAceptacion: ['Hay un enlace visible'],
          tareasTecnicas: ['Agregar la ruta'],
        },
        { codigo: 'H-01', historiaUsuario: '   ' },
      ],
    }).generarBacklog(DTO);
    expect(r.origen).toBe('gemini');
    const h2 = r.historias.find((h) => h.codigo === 'H-02')!;
    expect(h2.historiaUsuario).toBe(
      'Como cliente, quiero recuperar mi clave, para no perder el acceso.',
    );
    expect(h2.criteriosAceptacion).toEqual(['Hay un enlace visible']);
    // Lo que Gemini no devolvió bien se completa con la plantilla.
    expect(
      r.historias.find((h) => h.codigo === 'H-01')!.historiaUsuario,
    ).toContain('Como persona que usa');
    expect(r.historias).toHaveLength(3);
  });

  it('la prioridad no la decide el modelo', async () => {
    const r = await crear({
      historias: [
        {
          codigo: 'H-03',
          historiaUsuario: 'Como x, quiero y, para z.',
          prioridad: 'alta',
        },
      ],
    }).generarBacklog(DTO);
    expect(r.historias.find((h) => h.codigo === 'H-03')!.prioridad).toBe(
      'baja',
    );
  });

  it('ignora respuestas mal formadas', async () => {
    expect(
      (await crear({ historias: 'no es una lista' }).generarBacklog(DTO))
        .origen,
    ).toBe('mock');
    expect(
      (
        await crear({ historias: [null, 3, { codigo: 'X' }] }).generarBacklog(
          DTO,
        )
      ).origen,
    ).toBe('mock');
  });
});

describe('validación del backlog', () => {
  const validar = (cuerpo: unknown) =>
    validate(plainToInstance(BacklogHallazgosDto, cuerpo));

  it('acepta una petición completa', async () => {
    expect(await validar(DTO)).toHaveLength(0);
  });

  it('exige al menos un hallazgo y no más de 15', async () => {
    expect((await validar({ ...DTO, hallazgos: [] })).length).toBeGreaterThan(
      0,
    );
    const muchos = Array.from({ length: 16 }, (_, i) => ({
      ...DTO.hallazgos[0],
      codigo: `H-${i}`,
    }));
    expect(
      (await validar({ ...DTO, hallazgos: muchos })).length,
    ).toBeGreaterThan(0);
  });

  it('rechaza severidades fuera de rango', async () => {
    expect(
      (
        await validar({
          ...DTO,
          hallazgos: [{ ...DTO.hallazgos[0], severidad: 0 }],
        })
      ).length,
    ).toBeGreaterThan(0);
    expect(
      (
        await validar({
          ...DTO,
          hallazgos: [{ ...DTO.hallazgos[0], severidad: 5 }],
        })
      ).length,
    ).toBeGreaterThan(0);
  });
});
