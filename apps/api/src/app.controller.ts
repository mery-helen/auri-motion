import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service.js';

@ApiTags('app')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Retorna a mensagem de sauda��o da API.' })
  @ApiResponse({ status: 200, description: 'Sauda��o retornada com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou invǭlido.' })
  @ApiResponse({ status: 500, description: 'Erro interno do servidor.' })
  getHello(): string {
    return this.appService.getHello();
  }
}
