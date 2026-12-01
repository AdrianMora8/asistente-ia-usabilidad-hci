import { Body, Controller, Get, HttpCode, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import {
  AbrirNavegadorDto,
  AnalizarPaginaDto,
  CapturarPantallasDto,
} from './dto/analizar-pagina.dto';
import { esPeticionLocal, PaginaService } from './pagina.service';

@Controller('pagina')
export class PaginaController {
  constructor(private readonly pagina: PaginaService) {}

  @Post('analizar')
  @HttpCode(200)
  analizar(@Body() dto: AnalizarPaginaDto, @Req() req: Request) {
    return this.pagina.analizar(dto, esPeticionLocal(req));
  }

  @Post('navegador/abrir')
  @HttpCode(200)
  abrir(@Body() dto: AbrirNavegadorDto, @Req() req: Request) {
    return this.pagina.abrirNavegador(dto.url, esPeticionLocal(req));
  }

  @Get('navegador/estado')
  estado(@Req() req: Request) {
    return this.pagina.estadoNavegador(esPeticionLocal(req));
  }

  @Post('navegador/cerrar')
  @HttpCode(200)
  cerrar(@Req() req: Request) {
    return this.pagina.cerrarNavegador(esPeticionLocal(req));
  }

  @Post('navegador/capturar')
  @HttpCode(200)
  capturar(@Body() dto: CapturarPantallasDto, @Req() req: Request) {
    return this.pagina.capturar(dto, esPeticionLocal(req));
  }
}
