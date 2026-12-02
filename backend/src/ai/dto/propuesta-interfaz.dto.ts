import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import type { Resultado } from '../ai.types';

export class SistemaDto {
  @IsString()
  @Length(1, 100)
  nombre!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  url?: string;
}

export class HallazgoPropuestaDto {
  @IsString()
  @Length(1, 80)
  heuristica!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  pantalla?: string;

  @IsString()
  @Length(3, 400)
  problema!: string;

  @IsInt()
  @Min(0)
  @Max(4)
  severidad!: number;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  mejora?: string;
}

export class CriterioPropuestaDto {
  @IsString()
  @Length(1, 120)
  criterio!: string;

  @IsIn(['parcial', 'no_cumple'])
  estado!: 'parcial' | 'no_cumple';

  @IsOptional()
  @IsString()
  @MaxLength(400)
  mejora?: string;
}

export class TareaPropuestaDto {
  @IsString()
  @Length(1, 300)
  tarea!: string;

  @IsIn(['si', 'con_ayuda', 'no'])
  resultado!: Resultado;

  @IsString()
  @Length(1, 400)
  comentario!: string;
}

export class TablaEstructuraDto {
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  columnas!: string[];
}

/** Cómo es hoy la pantalla (sale del análisis de la página): la propuesta conserva su menú, tablas y botones. */
export class EstructuraPantallaDto {
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  menu?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  encabezados?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  campos?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(60, { each: true })
  botones?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => TablaEstructuraDto)
  tablas?: TablaEstructuraDto[];
}

/** Captura de la pantalla actual: la IA la ve para que el prototipo se parezca a la pantalla real. */
export class CapturaPantallaDto {
  @IsIn(['image/png', 'image/jpeg', 'image/webp'])
  mime!: 'image/png' | 'image/jpeg' | 'image/webp';

  /** Imagen en base64, sin el prefijo data:. El frontend la reduce antes de enviarla. */
  @IsString()
  @Matches(/^[A-Za-z0-9+/]+={0,2}$/, { message: 'La captura debe estar en base64.' })
  @MaxLength(1_800_000)
  datos!: string;
}

export class PropuestaInterfazDto {
  @ValidateNested()
  @Type(() => SistemaDto)
  sistema!: SistemaDto;

  /** Hasta 3 capturas de la pantalla que se rediseña. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => CapturaPantallaDto)
  capturas?: CapturaPantallaDto[];

  /** Pantalla que se debe rediseñar: los hallazgos recibidos son solo de esa pantalla. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  pantalla?: string;

  /** Cómo es hoy esa pantalla (estructura, menús, tablas, botones) para conservarla en el rediseño. */
  @IsOptional()
  @IsString()
  @MaxLength(600)
  descripcionPantalla?: string;

  /** Menú, encabezados, campos, botones y tablas de la pantalla, tomados del análisis de la página. */
  @IsOptional()
  @ValidateNested()
  @Type(() => EstructuraPantallaDto)
  estructura?: EstructuraPantallaDto;

  @IsArray()
  @ArrayMaxSize(40)
  @ValidateNested({ each: true })
  @Type(() => HallazgoPropuestaDto)
  hallazgos!: HallazgoPropuestaDto[];

  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => CriterioPropuestaDto)
  criterios!: CriterioPropuestaDto[];

  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => TareaPropuestaDto)
  tareas!: TareaPropuestaDto[];
}
