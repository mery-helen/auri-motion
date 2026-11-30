import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Role } from '../../../generated/prisma/client.js';
import { Roles } from '../../common/decorators/roles.decorator.js';

@ApiTags('admin')
@ApiBearerAuth()
@Controller('admin')
export class AdminController {
  @Get('ping')
  @Roles(Role.ADMIN)
  @ApiOperation({ summary: 'Rota mínima para validar bloqueio por papel.' })
  @ApiResponse({ status: 200, description: 'Acesso autorizado.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 403, description: 'Papel insuficiente.' })
  ping(): { ok: boolean } {
    return { ok: true };
  }
}
