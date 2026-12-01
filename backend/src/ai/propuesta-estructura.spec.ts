import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import type { ConfigService } from '@nestjs/config';
import { GeminiService } from './gemini.service';
import { sintetizarPropuesta } from './propuesta-synthesizer';
import { PropuestaInterfazDto } from './dto/propuesta-interfaz.dto';

const CLIENTES: PropuestaInterfazDto = {
  sistema: { nombre: 'Taller Demo' },
  pantalla: 'Clientes',
  estructura: {
    menu: ['Inicio', 'Clientes', 'Órdenes'],
    encabezados: ['Clientes'],
    botones: ['Nuevo cliente', 'Exportar'],
    tablas: [{ columnas: ['Nombre', 'Correo', 'Teléfono'] }],
  },
  hallazgos: [{ heuristica: 'H6 · Reconocimiento antes que recuerdo', pantalla: 'Clientes', problema: 'Los botones no tienen nombre accesible', severidad: 3 }],
  criterios: [],
  tareas: [],
};

describe('propuesta que conserva la estructura de la pantalla', () => {
  const html = sintetizarPropuesta(CLIENTES).prototipo.html;

  it('usa el menú de la pantalla analizada y marca la página actual', () => {
    expect(html).toContain('<a href="#">Inicio</a>');
    expect(html).toContain('<a href="#" aria-current="page">Clientes</a>');
    expect(html).toContain('<a href="#">Órdenes</a>');
    expect(html).not.toContain('Servicios');
  });

  it('conserva el encabezado, los botones y las columnas de la tabla', () => {
    expect(html).toContain('<h1>Clientes</h1>');
    expect(html).toContain('class="boton primario" href="#">Nuevo cliente</a>');
    expect(html).toContain('class="boton secundario" href="#">Exportar</a>');
    for (const c of ['Nombre', 'Correo', 'Teléfono']) expect(html).toContain(`<th scope="col">${c}</th>`);
    expect(html).toContain('[dato]');
  });

  it('no mezcla el contenido de ejemplo cuando hay una tabla real', () => {
    expect(html).not.toContain('Elemento de ejemplo');
  });

  it('escapa lo que viene de la página analizada', () => {
    const r = sintetizarPropuesta({ ...CLIENTES, estructura: { menu: ['<img src=x onerror=alert(1)>'] } });
    expect(r.prototipo.html).not.toContain('<img');
    expect(r.prototipo.html).toContain('&lt;img');
  });

  it('sin estructura mantiene la pantalla de ejemplo de siempre', () => {
    const base = sintetizarPropuesta({ ...CLIENTES, estructura: undefined, pantalla: undefined }).prototipo.html;
    expect(base).toContain('Servicios');
    expect(base).toContain('Elemento de ejemplo 1');
  });

  it('dibuja un formulario cuando la pantalla tiene campos', () => {
    const r = sintetizarPropuesta({ ...CLIENTES, estructura: { campos: ['Nombre', 'Correo'] } });
    expect(r.prototipo.html).toContain('<label for="c0">Nombre</label>');
    expect(r.prototipo.html).toContain('<label for="c1">Correo</label>');
  });
});

describe('validación de la estructura', () => {
  const validar = (e: unknown) => validate(plainToInstance(PropuestaInterfazDto, { ...CLIENTES, estructura: e }));

  it('acepta una estructura completa', async () => {
    expect(await validar(CLIENTES.estructura)).toHaveLength(0);
  });

  it('rechaza menús demasiado largos y textos enormes', async () => {
    expect((await validar({ menu: Array.from({ length: 13 }, (_, i) => `M${i}`) })).length).toBeGreaterThan(0);
    expect((await validar({ botones: ['x'.repeat(61)] })).length).toBeGreaterThan(0);
  });
});

describe('Gemini recibe la estructura de la pantalla', () => {
  it('la incluye en el texto enviado', async () => {
    const fetchSpy = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: () => Promise.resolve({ candidates: [{ content: { parts: [{ text: '{"resumen":"r"}' }] } }] }),
    } as unknown as Response);
    const servicio = new GeminiService({ get: jest.fn((k: string) => (k === 'GEMINI_API_KEY' ? 'clave-de-prueba' : undefined)) } as unknown as ConfigService);
    await servicio.proponer(CLIENTES);
    const cuerpo = JSON.parse((fetchSpy.mock.calls[0][1] as RequestInit).body as string);
    const texto: string = cuerpo.contents[0].parts[0].text;
    expect(texto).toContain('menú de navegación: Inicio, Clientes, Órdenes');
    expect(texto).toContain('botones: Nuevo cliente, Exportar');
    expect(texto).toContain('tabla con columnas: Nombre, Correo, Teléfono');
    fetchSpy.mockRestore();
  });
});
