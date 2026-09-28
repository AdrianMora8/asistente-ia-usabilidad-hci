import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AiService } from './ai.service';
import { AnalizarObservacionDto } from './dto/analizar-observacion.dto';

@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('analizar-observacion')
  @HttpCode(200)
  analizar(@Body() dto: AnalizarObservacionDto) {
    return this.ai.analizar(dto);
  }
}
