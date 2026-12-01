import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AiModule } from './ai/ai.module';
import { PaginaModule } from './pagina/pagina.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), AiModule, PaginaModule],
  controllers: [AppController],
})
export class AppModule {}
