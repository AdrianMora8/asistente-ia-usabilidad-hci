import type { AnalizarObservacionDto } from './dto/analizar-observacion.dto';
import type { AnalisisResultado, Nivel } from './ai.types';

export interface Regla {
  categoria: string;
  patron: RegExp;
  base: Nivel;
  historia: string;
  criterios: string[];
  tareas: string[];
  recomendacion: string;
}

export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export const REGLAS: Regla[] = [
  {
    categoria: 'Filtros y búsqueda',
    patron: /\b(filtro|filtros)\b/,
    base: 'media',
    historia:
      'Como investigador, quiero un filtro visible y fácil de usar, para encontrar información sin esfuerzo.',
    criterios: [
      'El filtro es visible sin hacer scroll',
      'El filtro muestra resultados en menos de 2 segundos',
      'El filtro se puede limpiar con un solo clic',
    ],
    tareas: [
      'Reubicar el filtro en la cabecera de la pantalla',
      'Agregar un botón para limpiar todos los filtros',
      'Medir el tiempo de respuesta del filtro y optimizar la consulta',
    ],
    recomendacion: 'Ubicar el filtro en una zona destacada y simplificar sus opciones.',
  },
  {
    categoria: 'Rendimiento',
    patron: /\b(lento|lenta|lentitud|demora|demoro|tarda|tardo)\b/,
    base: 'alta',
    historia:
      'Como usuario, quiero que la pantalla responda rápido, para completar mi tarea sin esperas.',
    criterios: [
      'La pantalla carga en menos de 3 segundos',
      'Se muestra un indicador de carga cuando la operación tarda más de 1 segundo',
    ],
    tareas: [
      'Medir el tiempo de carga de la pantalla y fijar un presupuesto de 3 segundos',
      'Agregar un indicador de carga a las operaciones lentas',
      'Cargar bajo demanda los datos que no se muestran al inicio',
    ],
    recomendacion: 'Optimizar la carga y mostrar retroalimentación de progreso.',
  },
  {
    categoria: 'Botones y acciones',
    patron: /\b(boton|botones)\b/,
    base: 'alta',
    historia:
      'Como usuario, quiero encontrar el botón de acción principal fácilmente, para completar mi tarea sin confusión.',
    criterios: [
      'El botón principal es visible sin hacer scroll',
      'El botón usa un contraste de color suficiente frente al fondo',
    ],
    tareas: [
      'Mover el botón principal a una zona visible y predecible',
      'Ajustar el color del botón para cumplir contraste 4.5:1',
      'Agregar una etiqueta accesible al botón',
    ],
    recomendacion:
      'Aumentar la jerarquía visual del botón principal y ubicarlo en una zona predecible.',
  },
  {
    categoria: 'Navegación y etiquetas',
    patron: /\b(menu|etiqueta|nombre|confuso|confusa|confundio|entendio)\b/,
    base: 'media',
    historia:
      'Como usuario, quiero etiquetas de navegación claras, para saber dónde encontrar cada función.',
    criterios: [
      'Cada opción del menú describe su contenido con una palabra reconocible',
      'Los usuarios encuentran la opción correcta al primer intento',
    ],
    tareas: [
      'Renombrar las opciones del menú con el vocabulario del usuario',
      'Validar los nuevos nombres con una prueba rápida de tarjetas',
    ],
    recomendacion: 'Renombrar las etiquetas ambiguas usando el vocabulario del usuario.',
  },
];

export const REGLA_GENERAL: Regla = {
  categoria: 'Interfaz general',
  patron: /$^/,
  base: 'media',
  historia:
    'Como usuario, quiero que la interfaz sea clara y predecible, para completar mis tareas sin dificultad.',
  criterios: [
    'La tarea se completa sin ayuda',
    'El usuario no comete errores en el primer intento',
  ],
  tareas: [
    'Revisar el flujo de la tarea e identificar el paso que genera fricción',
    'Simplificar o reordenar los pasos del flujo',
  ],
  recomendacion:
    'Revisar el flujo de la tarea y simplificar los pasos que generan fricción.',
};

export function sintetizarMock(dto: AnalizarObservacionDto): AnalisisResultado {
  const texto = normalizar(`${dto.comentario} ${dto.problemaDetectado ?? ''}`);
  const regla = REGLAS.find((r) => r.patron.test(texto)) ?? REGLA_GENERAL;

  let severidad: Nivel = regla.base;
  if (dto.resultado === 'no' || dto.numeroErrores >= 3) {
    severidad = 'alta';
  } else if (dto.resultado === 'si' && dto.numeroErrores === 0) {
    severidad = 'baja';
  }

  return {
    origen: 'mock',
    historiaUsuario: regla.historia,
    criteriosAceptacion: [...regla.criterios],
    tareasTecnicas: [...regla.tareas],
    severidad,
    prioridad: severidad,
    recomendacion: regla.recomendacion,
  };
}
