import { Module } from '@nestjs/common';
import { PaginaController } from './pagina.controller';
import { PaginaService } from './pagina.service';

@Module({
  controllers: [PaginaController],
  providers: [PaginaService],
})
export class PaginaModule {}
