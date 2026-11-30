import { AiService } from './ai.service';
import type { GeminiService } from './gemini.service';
import { sintetizarMock } from './mock-synthesizer';
import type { AnalizarObservacionDto } from './dto/analizar-observacion.dto';

const dto: AnalizarObservacionDto = {
  participanteId: 'P1',
  tareaId: 'T1',
  resultado: 'no',
  tiempoSegundos: 40,
  numeroErrores: 3,
  comentario: 'No encontró el botón',
};

const completo = {
  historiaUsuario: 'Como usuario, quiero un botón visible, para guardar rápido.',
  criteriosAceptacion: ['El botón es visible', 'El botón tiene buen contraste'],
  tareasTecnicas: ['Mover el botón a la cabecera', 'Ajustar el contraste del botón'],
  severidad: 'alta',
  prioridad: 'media',
  recomendacion: 'Destacar el botón principal.',
};

function crear(respuesta: unknown) {
  const gemini = { analizar: jest.fn().mockResolvedValue(respuesta) };
  return new AiService(gemini as unknown as GeminiService);
}

describe('AiService', () => {
  it('usa el mock cuando Gemini devuelve null', async () => {
    expect(await crear(null).analizar(dto)).toEqual(sintetizarMock(dto));
  });

  it('usa los datos de Gemini cuando son válidos', async () => {
    expect(await crear(completo).analizar(dto)).toEqual({ origen: 'gemini', ...completo });
  });

  it('rellena los campos faltantes desde el mock', async () => {
    const mock = sintetizarMock(dto);
    const r = await crear({ historiaUsuario: 'Como usuario, quiero X, para Y.' }).analizar(dto);
    expect(r.origen).toBe('gemini');
    expect(r.historiaUsuario).toBe('Como usuario, quiero X, para Y.');
    expect(r.criteriosAceptacion).toEqual(mock.criteriosAceptacion);
    expect(r.tareasTecnicas).toEqual(mock.tareasTecnicas);
    expect(r.severidad).toBe(mock.severidad);
    expect(r.prioridad).toBe(mock.prioridad);
    expect(r.recomendacion).toBe(mock.recomendacion);
  });

  it('reemplaza una severidad inválida por la del mock', async () => {
    const r = await crear({ ...completo, severidad: 'critica' }).analizar(dto);
    expect(r.severidad).toBe(sintetizarMock(dto).severidad);
  });

  it('normaliza la lista de criterios', async () => {
    const mock = sintetizarMock(dto);
    expect((await crear({ ...completo, criteriosAceptacion: 'no es lista' }).analizar(dto)).criteriosAceptacion).toEqual(mock.criteriosAceptacion);
    expect((await crear({ ...completo, criteriosAceptacion: ['uno', '', '  ', 'dos'] }).analizar(dto)).criteriosAceptacion).toEqual(['uno', 'dos']);
    const siete = ['1', '2', '3', '4', '5', '6', '7'];
    expect((await crear({ ...completo, criteriosAceptacion: siete }).analizar(dto)).criteriosAceptacion).toEqual(['1', '2', '3', '4', '5']);
  });

  it('normaliza la lista de tareas técnicas', async () => {
    const mock = sintetizarMock(dto);
    expect((await crear({ ...completo, tareasTecnicas: 'no es lista' }).analizar(dto)).tareasTecnicas).toEqual(mock.tareasTecnicas);
    expect((await crear({ ...completo, tareasTecnicas: [] }).analizar(dto)).tareasTecnicas).toEqual(mock.tareasTecnicas);
    expect((await crear({ ...completo, tareasTecnicas: ['  Una ', '', 5, 'Dos'] }).analizar(dto)).tareasTecnicas).toEqual(['Una', 'Dos']);
    const siete = ['1', '2', '3', '4', '5', '6', '7'];
    expect((await crear({ ...completo, tareasTecnicas: siete }).analizar(dto)).tareasTecnicas).toEqual(['1', '2', '3', '4', '5']);
  });

  it('usa el mock cuando Gemini devuelve un objeto vacío', async () => {
    const r = await crear({}).analizar(dto);
    expect(r.origen).toBe('mock');
  });

  it('recorta los espacios de los textos', async () => {
    const r = await crear({ ...completo, historiaUsuario: '  Como usuario, quiero X, para Y.  ', recomendacion: '  Mejorar.  ' }).analizar(dto);
    expect(r.historiaUsuario).toBe('Como usuario, quiero X, para Y.');
    expect(r.recomendacion).toBe('Mejorar.');
  });

  it('no lanza excepción cuando Gemini devuelve null', async () => {
    await expect(crear(null).analizar(dto)).resolves.toBeDefined();
  });
});
