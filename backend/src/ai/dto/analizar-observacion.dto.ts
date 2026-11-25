import { IsIn, IsInt, IsOptional, IsString, Length, Max, MaxLength, Min } from 'class-validator';
import type { Resultado } from '../ai.types';

export class AnalizarObservacionDto {
  @IsString()
  @Length(1, 20)
  participanteId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  perfilParticipante?: string;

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
}
