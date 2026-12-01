import { BadRequestException, Injectable } from '@nestjs/common';
import { GeminiService } from './gemini.service';
import { sintetizarMock } from './mock-synthesizer';
import type { AnalizarObservacionDto } from './dto/analizar-observacion.dto';
import { prioridadDe, sintetizarBacklog } from './backlog-synthesizer';
import { sintetizarPropuesta } from './propuesta-synthesizer';
import { sintetizarResumen } from './resumen-synthesizer';
import { sanitizarHtml } from './sanitizar-html';
import type { BacklogHallazgosDto } from './dto/backlog-hallazgos.dto';
import type { PropuestaInterfazDto } from './dto/propuesta-interfaz.dto';
import type { ResumirEvaluacionDto } from './dto/resumir-evaluacion.dto';
import type {
  AnalisisResultado,
  BacklogResultado,
  CambioPropuesto,
  HistoriaBacklog,
  CategoriaResumen,
  Nivel,
  PropuestaResultado,
  ResumenResultado,
} from './ai.types';

const NIVELES: Nivel[] = ['alta', 'media', 'baja'];

function textoValido(valor: unknown): string | undefined {
  return typeof valor === 'string' && valor.trim() !== '' ? valor.trim() : undefined;
}

function listaValida(valor: unknown): string[] | undefined {
  if (!Array.isArray(valor)) return undefined;
  const items = valor
    .filter((v): v is string => typeof v === 'string' && v.trim() !== '')
    .map((v) => v.trim())
    .slice(0, 5);
  return items.length > 0 ? items : undefined;
}

function nivelValido(valor: unknown): Nivel | undefined {
  return NIVELES.find((n) => n === valor);
}

function categoriasValidas(valor: unknown): CategoriaResumen[] | undefined {
  if (!Array.isArray(valor)) return undefined;
  const items = valor
    .filter(
      (c): c is CategoriaResumen =>
        typeof c === 'object' &&
        c !== null &&
        typeof (c as CategoriaResumen).nombre === 'string' &&
        (c as CategoriaResumen).nombre.trim() !== '' &&
        Number.isInteger((c as CategoriaResumen).cantidad) &&
        (c as CategoriaResumen).cantidad >= 0,
    )
    .map((c) => ({ nombre: c.nombre.trim(), cantidad: c.cantidad }))
    .slice(0, 8);
  return items.length > 0 ? items : undefined;
}

function cambiosValidos(valor: unknown): CambioPropuesto[] | undefined {
  if (!Array.isArray(valor)) return undefined;
  const items = valor
    .filter(
      (c): c is CambioPropuesto =>
        typeof c === 'object' &&
        c !== null &&
        textoValido((c as CambioPropuesto).problema) !== undefined &&
        textoValido((c as CambioPropuesto).cambio) !== undefined &&
        textoValido((c as CambioPropuesto).principio) !== undefined,
    )
    .map((c) => ({
      problema: c.problema.trim().slice(0, 300),
      cambio: c.cambio.trim().slice(0, 400),
      principio: c.principio.trim().slice(0, 120),
    }))
    .slice(0, 10);
  return items.length > 0 ? items : undefined;
}

@Injectable()
export class AiService {
  constructor(private readonly gemini: GeminiService) {}

  async analizar(dto: AnalizarObservacionDto): Promise<AnalisisResultado> {
    const base = sintetizarMock(dto);
    const parcial = await this.gemini.analizar(dto);
    if (!parcial) return base;

    const historiaUsuario = textoValido(parcial.historiaUsuario);
    const criteriosAceptacion = listaValida(parcial.criteriosAceptacion);
    const tareasTecnicas = listaValida(parcial.tareasTecnicas);
    const severidad = nivelValido(parcial.severidad);
    const prioridad = nivelValido(parcial.prioridad);
    const recomendacion = textoValido(parcial.recomendacion);

    const aportesValidos = [historiaUsuario, criteriosAceptacion, tareasTecnicas, severidad, prioridad, recomendacion].filter(
      (v) => v !== undefined,
    );
    if (aportesValidos.length === 0) return base;

    return {
      origen: 'gemini',
      historiaUsuario: historiaUsuario ?? base.historiaUsuario,
      criteriosAceptacion: criteriosAceptacion ?? base.criteriosAceptacion,
      tareasTecnicas: tareasTecnicas ?? base.tareasTecnicas,
      severidad: severidad ?? base.severidad,
      prioridad: prioridad ?? base.prioridad,
      recomendacion: recomendacion ?? base.recomendacion,
    };
  }

  async resumir(dto: ResumirEvaluacionDto): Promise<ResumenResultado> {
    const base = sintetizarResumen(dto);
    const parcial = await this.gemini.resumir(dto);
    if (!parcial) return base;

    const resumen = textoValido(parcial.resumen);
    const categorias = categoriasValidas(parcial.categorias);
    const prioridades = listaValida(parcial.prioridades);
    const recomendaciones = listaValida(parcial.recomendaciones);
    if (!resumen && !categorias && !prioridades && !recomendaciones) return base;

    return {
      origen: 'gemini',
      resumen: resumen ?? base.resumen,
      categorias: categorias ?? base.categorias,
      prioridades: prioridades ?? base.prioridades,
      recomendaciones: recomendaciones ?? base.recomendaciones,
    };
  }

  /** Una historia de usuario por hallazgo: Gemini redacta; lo que falte o llegue mal se completa con la plantilla. */
  async generarBacklog(dto: BacklogHallazgosDto): Promise<BacklogResultado> {
    const base = sintetizarBacklog(dto);
    const parcial = await this.gemini.backlog(dto);
    if (!parcial || !Array.isArray(parcial.historias)) return base;

    let aportes = 0;
    const historias: HistoriaBacklog[] = base.historias.map((h) => {
      const de = parcial.historias as Partial<HistoriaBacklog>[];
      const propia = de.find((x) => typeof x === 'object' && x !== null && x.codigo === h.codigo);
      const historiaUsuario = textoValido(propia?.historiaUsuario);
      const criteriosAceptacion = listaValida(propia?.criteriosAceptacion);
      const tareasTecnicas = listaValida(propia?.tareasTecnicas);
      if (!historiaUsuario && !criteriosAceptacion && !tareasTecnicas) return h;
      aportes += 1;
      return {
        codigo: h.codigo,
        historiaUsuario: historiaUsuario ?? h.historiaUsuario,
        criteriosAceptacion: criteriosAceptacion ?? h.criteriosAceptacion,
        tareasTecnicas: tareasTecnicas ?? h.tareasTecnicas,
        // La prioridad sale de la severidad revisada por la persona, no de lo que diga el modelo.
        prioridad: prioridadDe(dto.hallazgos.find((x) => x.codigo === h.codigo)?.severidad ?? 1),
      };
    });
    return aportes === 0 ? base : { origen: 'gemini', historias };
  }

  async proponerInterfaz(dto: PropuestaInterfazDto): Promise<PropuestaResultado> {
    const tareasConProblema = dto.tareas.filter((t) => t.resultado !== 'si');
    if (dto.hallazgos.length === 0 && dto.criterios.length === 0 && tareasConProblema.length === 0) {
      throw new BadRequestException('Registra al menos un hallazgo, un criterio incumplido o una tarea con problemas.');
    }

    const base = sintetizarPropuesta(dto);
    const parcial = await this.gemini.proponer(dto);
    if (!parcial) return base;

    const resumen = textoValido(parcial.resumen);
    const cambios = cambiosValidos(parcial.cambios);
    const titulo = textoValido(parcial.prototipo?.titulo);
    const htmlBruto = typeof parcial.prototipo?.html === 'string' ? parcial.prototipo.html : '';
    const html = sanitizarHtml(htmlBruto);
    const htmlUtil = html.length >= 200 && html.includes('<');
    if (!resumen && !cambios && !htmlUtil) return base;

    return {
      origen: 'gemini',
      resumen: resumen ?? base.resumen,
      cambios: cambios ?? base.cambios,
      prototipo: {
        titulo: titulo ?? base.prototipo.titulo,
        html: htmlUtil ? html : base.prototipo.html,
      },
    };
  }
}
