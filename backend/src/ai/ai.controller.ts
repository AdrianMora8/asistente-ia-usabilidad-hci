import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AiService } from './ai.service';
import { BacklogHallazgosDto } from './dto/backlog-hallazgos.dto';
import { AnalizarObservacionDto } from './dto/analizar-observacion.dto';
import { PropuestaInterfazDto } from './dto/propuesta-interfaz.dto';
import { ResumirEvaluacionDto } from './dto/resumir-evaluacion.dto';

@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('analizar-observacion')
  @HttpCode(200)
  analizar(@Body() dto: AnalizarObservacionDto) {
    return this.ai.analizar(dto);
  }

  @Post('propuesta-interfaz')
  @HttpCode(200)
  proponer(@Body() dto: PropuestaInterfazDto) {
    return this.ai.proponerInterfaz(dto);
  }

  @Post('backlog-hallazgos')
  @HttpCode(200)
  backlog(@Body() dto: BacklogHallazgosDto) {
    return this.ai.generarBacklog(dto);
  }

  @Post('resumen-evaluacion')
  @HttpCode(200)
  resumir(@Body() dto: ResumirEvaluacionDto) {
    return this.ai.resumir(dto);
  }
}
