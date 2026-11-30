import { Injectable } from '@nestjs/common';
import { GeminiService } from './gemini.service';
import { sintetizarMock } from './mock-synthesizer';
import type { AnalizarObservacionDto } from './dto/analizar-observacion.dto';
import type { AnalisisResultado, Nivel } from './ai.types';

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
}
