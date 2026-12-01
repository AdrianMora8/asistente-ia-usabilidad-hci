import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class AnalizarPaginaDto {
  /** Dirección pública de la página. Con `html` es solo el origen (opcional). */
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  url?: string;

  /** HTML pegado por la persona (para páginas con login o que se construyen con JavaScript). */
  @IsOptional()
  @IsString()
  @MaxLength(2_000_000)
  html?: string;

  /** Ejecuta el JavaScript de la página con el navegador y mide contraste y tamaño de controles. Solo en el mismo equipo. */
  @IsOptional()
  @IsBoolean()
  renderizar?: boolean;

  /** Acepta localhost y redes privadas. Solo en el mismo equipo. */
  @IsOptional()
  @IsBoolean()
  permitirLocal?: boolean;
}

export class AbrirNavegadorDto {
  @IsString()
  @MaxLength(2000)
  url!: string;
}

export class CapturarPantallasDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(30)
  maxPantallas?: number;

  /** true = analiza solo la pantalla que la persona tiene abierta, sin recorrer el menú. */
  @IsOptional()
  @IsBoolean()
  soloActual?: boolean;
}
