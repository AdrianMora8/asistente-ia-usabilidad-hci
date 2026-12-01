import type { ResumirEvaluacionDto } from './dto/resumir-evaluacion.dto';
import type { ResumenResultado } from './ai.types';
import { normalizar, REGLA_GENERAL, REGLAS } from './mock-synthesizer';
import type { Regla } from './mock-synthesizer';

interface Grupo {
  regla: Regla;
  cantidad: number;
  errores: number;
  sinExito: number;
}

const plural = (n: number, singular: string, pluralTexto: string) => `${n} ${n === 1 ? singular : pluralTexto}`;

/** Resumen determinista para cuando no hay IA: agrupa por las mismas palabras clave del análisis simulado. */
export function sintetizarResumen(dto: ResumirEvaluacionDto): ResumenResultado {
  const obs = dto.observaciones;
  const total = obs.length;
  const participantes = new Set(obs.map((o) => o.participanteId)).size;
  const exitosas = obs.filter((o) => o.resultado === 'si').length;
  const tasa = Math.round((exitosas / total) * 100);
  const tiempo = Math.round(obs.reduce((suma, o) => suma + o.tiempoSegundos, 0) / total);
  const errores = obs.reduce((suma, o) => suma + o.numeroErrores, 0);
  const conSatisfaccion = obs.filter((o) => o.satisfaccion !== undefined);
  const satisfaccion =
    conSatisfaccion.length === 0
      ? null
      : Math.round((conSatisfaccion.reduce((suma, o) => suma + (o.satisfaccion ?? 0), 0) / conSatisfaccion.length) * 10) / 10;

  const grupos = new Map<string, Grupo>();
  for (const o of obs) {
    const texto = normalizar(`${o.comentario} ${o.problemaDetectado ?? ''}`);
    const regla = REGLAS.find((r) => r.patron.test(texto)) ?? REGLA_GENERAL;
    const grupo = grupos.get(regla.categoria) ?? { regla, cantidad: 0, errores: 0, sinExito: 0 };
    grupo.cantidad += 1;
    grupo.errores += o.numeroErrores;
    if (o.resultado !== 'si') grupo.sinExito += 1;
    grupos.set(regla.categoria, grupo);
  }
  const ordenados = [...grupos.values()].sort(
    (a, b) =>
      b.sinExito - a.sinExito ||
      b.errores - a.errores ||
      b.cantidad - a.cantidad ||
      a.regla.categoria.localeCompare(b.regla.categoria),
  );
  const principal = ordenados[0];

  const resumen = [
    `Se analizaron ${plural(total, 'observación', 'observaciones')} de ${plural(participantes, 'participante', 'participantes')}.`,
    `La tasa de éxito fue de ${tasa} %, el tiempo promedio de ${tiempo} s y se registraron ${plural(errores, 'error', 'errores')}${satisfaccion === null ? '' : `, con una satisfacción promedio de ${satisfaccion} sobre 5`}.`,
    `La categoría con más fricción fue «${principal.regla.categoria}» (${plural(principal.sinExito, 'tarea sin éxito', 'tareas sin éxito')} y ${plural(principal.errores, 'error', 'errores')}).`,
    total < 3 ? 'Con menos de 3 observaciones, estas conclusiones son solo orientativas.' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const top = ordenados.slice(0, 3);
  const recomendaciones = [...new Set(top.map((g) => g.regla.recomendacion))];

  return {
    origen: 'mock',
    resumen,
    categorias: ordenados.slice(0, 5).map((g) => ({ nombre: g.regla.categoria, cantidad: g.cantidad })),
    prioridades: top.map(
      (g) =>
        `Atender «${g.regla.categoria}»: ${plural(g.sinExito, 'tarea sin éxito', 'tareas sin éxito')} y ${plural(g.errores, 'error', 'errores')} en ${plural(g.cantidad, 'observación', 'observaciones')}.`,
    ),
    recomendaciones,
  };
}
