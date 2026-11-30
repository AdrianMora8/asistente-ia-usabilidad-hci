import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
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
import type { Nivel, Resultado } from '../ai.types';

export class ObservacionResumenDto {
  @IsString()
  @Length(1, 20)
  participanteId!: string;

  @IsString()
  @Length(1, 20)
  tareaId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  tareaDescripcion?: string;

  @IsIn(['si', 'con_ayuda', 'no'])
  resultado!: Resultado;

  @IsInt()
  @Min(0)
  @Max(3600)
  tiempoSegundos!: number;

  @IsInt()
  @Min(0)
  @Max(100)
  numeroErrores!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5)
  satisfaccion?: number;

  @IsString()
  @Length(3, 1000)
  comentario!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  problemaDetectado?: string;

  @IsOptional()
  @IsIn(['alta', 'media', 'baja'])
  severidad?: Nivel;
}

export class ResumirEvaluacionDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ObservacionResumenDto)
  observaciones!: ObservacionResumenDto[];
}
