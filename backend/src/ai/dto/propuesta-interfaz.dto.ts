import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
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

export class PropuestaInterfazDto {
  @ValidateNested()
  @Type(() => SistemaDto)
  sistema!: SistemaDto;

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
