import { normalizar, sintetizarMock } from './mock-synthesizer';
import type { AnalizarObservacionDto } from './dto/analizar-observacion.dto';

const base: AnalizarObservacionDto = {
  participanteId: 'P1',
  tareaId: 'T1',
  resultado: 'con_ayuda',
  tiempoSegundos: 30,
  numeroErrores: 1,
  comentario: 'texto neutro',
};
const con = (cambios: Partial<AnalizarObservacionDto>): AnalizarObservacionDto => ({
  ...base,
  ...cambios,
});

describe('mock-synthesizer', () => {
  it('normalizar quita acentos y pasa a minúsculas', () => {
    expect(normalizar('BotÓN Lento')).toBe('boton lento');
  });

  it('aplica la regla de filtro', () => {
    const r = sintetizarMock(con({ comentario: 'No encontró el filtro' }));
    expect(r.historiaUsuario).toContain('filtro visible');
  });

  it('aplica la regla de filtro en plural', () => {
    const r = sintetizarMock(con({ comentario: 'Los filtros confunden' }));
    expect(r.historiaUsuario).toContain('filtro visible');
  });

  it('aplica la regla de rendimiento', () => {
    const r = sintetizarMock(con({ comentario: 'La página es muy lenta' }));
    expect(r.historiaUsuario).toContain('responda rápido');
  });

  it('aplica la regla de rendimiento con acento', () => {
    const r = sintetizarMock(con({ comentario: 'Se demoró mucho' }));
    expect(r.historiaUsuario).toContain('responda rápido');
  });

  it('aplica la regla de botón', () => {
    const r = sintetizarMock(con({ comentario: 'No vio el botón de guardar' }));
    expect(r.historiaUsuario).toContain('botón de acción principal');
  });

  it('aplica la regla de navegación', () => {
    const r = sintetizarMock(
      con({ comentario: 'Dudó entre Notas y Rendimiento por el nombre del menú' }),
    );
    expect(r.historiaUsuario).toContain('etiquetas de navegación');
  });

  it('aplica la regla general', () => {
    const r = sintetizarMock(con({ comentario: 'Todo bien' }));
    expect(r.historiaUsuario).toContain('clara y predecible');
  });

  it('también evalúa problemaDetectado', () => {
    const r = sintetizarMock(
      con({ comentario: 'sin comentarios', problemaDetectado: 'El botón no se ve' }),
    );
    expect(r.historiaUsuario).toContain('botón de acción principal');
  });

  it('respeta el orden de las reglas', () => {
    const r = sintetizarMock(con({ comentario: 'El botón del filtro es lento' }));
    expect(r.historiaUsuario).toContain('filtro visible');
  });

  it('severidad alta cuando el resultado es no', () => {
    const r = sintetizarMock(con({ resultado: 'no', numeroErrores: 0, comentario: 'Todo bien' }));
    expect(r.severidad).toBe('alta');
  });

  it('severidad alta con 3 o más errores', () => {
    expect(sintetizarMock(con({ numeroErrores: 3 })).severidad).toBe('alta');
  });

  it('severidad baja cuando fue exitoso y sin errores', () => {
    const r = sintetizarMock(
      con({ resultado: 'si', numeroErrores: 0, comentario: 'No encontró el botón' }),
    );
    expect(r.severidad).toBe('baja');
  });

  it('usa la severidad base de la regla en el resto de casos', () => {
    expect(sintetizarMock(con({ comentario: 'No encontró el filtro' })).severidad).toBe('media');
    expect(sintetizarMock(con({ comentario: 'No vio el botón' })).severidad).toBe('alta');
  });

  it('la prioridad es igual a la severidad', () => {
    const r = sintetizarMock(con({ comentario: 'No encontró el filtro' }));
    expect(r.prioridad).toBe(r.severidad);
  });

  it('devuelve la forma esperada', () => {
    const r = sintetizarMock(base);
    expect(r.origen).toBe('mock');
    expect(r.criteriosAceptacion.length).toBeGreaterThanOrEqual(2);
    expect(r.criteriosAceptacion.length).toBeLessThanOrEqual(5);
    r.criteriosAceptacion.forEach((c) => {
      expect(typeof c).toBe('string');
      expect(c.trim()).not.toBe('');
    });
  });

  it('propone entre 2 y 4 tareas técnicas no vacías para cada tipo de observación', () => {
    const comentarios = [
      'No encontró el filtro',
      'La página es muy lenta',
      'No vio el botón',
      'El menú es confuso',
      'Todo bien',
    ];
    for (const comentario of comentarios) {
      const r = sintetizarMock(con({ comentario }));
      expect(r.tareasTecnicas.length).toBeGreaterThanOrEqual(2);
      expect(r.tareasTecnicas.length).toBeLessThanOrEqual(4);
      r.tareasTecnicas.forEach((t) => expect(t.trim()).not.toBe(''));
    }
  });

  it('no comparte las tareas técnicas entre llamadas', () => {
    const primero = sintetizarMock(base);
    primero.tareasTecnicas.push('extra');
    expect(sintetizarMock(base).tareasTecnicas).not.toContain('extra');
  });

  it('no comparte referencias entre llamadas', () => {
    const primero = sintetizarMock(base);
    primero.criteriosAceptacion.push('extra');
    expect(sintetizarMock(base).criteriosAceptacion).toHaveLength(2);
  });
});
