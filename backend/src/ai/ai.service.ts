import { Injectable } from '@nestjs/common';
import { GeminiService } from './gemini.service';
import { sintetizarMock } from './mock-synthesizer';
import type { AnalizarObservacionDto } from './dto/analizar-observacion.dto';
import { sintetizarResumen } from './resumen-synthesizer';
import type { ResumirEvaluacionDto } from './dto/resumir-evaluacion.dto';
import type { AnalisisResultado, CategoriaResumen, Nivel, ResumenResultado } from './ai.types';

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
}
