import type {
  BacklogHallazgosDto,
  HallazgoBacklogDto,
} from './dto/backlog-hallazgos.dto';
import type { BacklogResultado, HistoriaBacklog, Nivel } from './ai.types';
import { HEURISTICAS, numeroHeuristica } from './propuesta-synthesizer';

/** Lo que la persona necesita según la heurística que se violó. */
const NECESIDAD: Record<number, string> = {
  1: 'ver siempre qué está pasando',
  2: 'entender los términos y el lenguaje de la pantalla',
  3: 'poder cancelar, volver atrás y recuperar mi acceso',
  4: 'que los botones, etiquetas y avisos se vean y se llamen igual',
  5: 'que el sistema me ayude a no equivocarme',
  6: 'tener a la vista las opciones y la información',
  7: 'llegar más rápido a lo que hago con frecuencia',
  8: 'ver solo lo necesario, sin ruido',
  9: 'entender los errores y saber cómo corregirlos',
  10: 'encontrar ayuda cuando la necesito',
};

const recorta = (texto: string, max: number) =>
  texto.length > max ? `${texto.slice(0, max - 1).trimEnd()}…` : texto;

export function prioridadDe(severidad: number): Nivel {
  if (severidad >= 3) return 'alta';
  return severidad === 2 ? 'media' : 'baja';
}

export function historiaDeHallazgo(
  sistema: string,
  h: HallazgoBacklogDto,
): HistoriaBacklog {
  const n = numeroHeuristica(h.heuristica);
  const base = n !== null ? HEURISTICAS[n] : null;
  const necesidad =
    (n !== null && NECESIDAD[n]) || 'completar mis tareas sin obstáculos';
  const donde = h.pantalla ? ` en la pantalla ${h.pantalla}` : '';
  const problema = recorta(h.problema.trim(), 140);
  const mejora = h.mejora?.trim();

  const criterios = [
    mejora
      ? `Se aplica la mejora: ${recorta(mejora, 200)}`
      : `Se corrige el problema: ${problema}`,
    `Al volver a analizar la página${donde}, el problema «${problema}» ya no aparece.`,
    base
      ? `La corrección respeta la heurística de Nielsen H${n}: ${base.nombre}.`
      : 'La corrección no empeora ninguna otra pantalla.',
  ];
  const tareas = [
    mejora
      ? `Implementar: ${recorta(mejora, 200)}`
      : `Diseñar e implementar la corrección de: ${problema}`,
    'Volver a analizar la página y comprobar que el hallazgo desaparece',
    'Validar la mejora con personas usuarias en la versión final',
  ];

  return {
    codigo: h.codigo,
    historiaUsuario: `Como persona que usa «${sistema}»${donde}, quiero ${necesidad}, para que «${problema}» deje de ser un obstáculo.`,
    criteriosAceptacion: criterios,
    tareasTecnicas: tareas,
    prioridad: prioridadDe(h.severidad),
  };
}

/** Backlog determinista para cuando no hay IA: una historia por hallazgo, de la más grave a la menos grave. */
export function sintetizarBacklog(dto: BacklogHallazgosDto): BacklogResultado {
  const sistema = dto.sistema.nombre.trim();
  const ordenados = [...dto.hallazgos].sort(
    (a, b) => b.severidad - a.severidad,
  );
  return {
    origen: 'mock',
    historias: ordenados.map((h) => historiaDeHallazgo(sistema, h)),
  };
}
