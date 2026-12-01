import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { SistemaDto } from './propuesta-interfaz.dto';

export class HallazgoBacklogDto {
  /** Código del hallazgo en la matriz de trazabilidad, por ejemplo «H-01». */
  @IsString()
  @Length(1, 10)
  codigo!: string;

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
  @Min(1)
  @Max(4)
  severidad!: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  evidencia?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  mejora?: string;
}

export class BacklogHallazgosDto {
  @ValidateNested()
  @Type(() => SistemaDto)
  sistema!: SistemaDto;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(15)
  @ValidateNested({ each: true })
  @Type(() => HallazgoBacklogDto)
  hallazgos!: HallazgoBacklogDto[];
}
