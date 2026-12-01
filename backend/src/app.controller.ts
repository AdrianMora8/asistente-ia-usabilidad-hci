import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get('health')
  salud() {
    return { status: 'ok' };
  }
}
