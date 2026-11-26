import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { ListPatientsQueryDto } from './dto/list-patients-query.dto.js';
import { PatientListItemDto } from './dto/patient-list-item.dto.js';
import { PatientResponseDto } from './dto/patient-response.dto.js';
import { PatientsService } from './patients.service.js';

type AuthenticatedUser = { userId: string; role: string };

@ApiTags('patients')
@ApiBearerAuth()
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Post()
  @ApiOperation({ summary: 'Cadastra um paciente na carteira do fisioterapeuta.' })
  @ApiBody({ type: CreatePatientDto })
  @ApiResponse({ status: 201, description: 'Paciente cadastrado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 409, description: 'CPF já está em uso.' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePatientDto,
  ): Promise<PatientResponseDto> {
    return this.patientsService.create(user.userId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista pacientes ativos da carteira do fisioterapeuta.' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Busca parcial por nome (case-insensitive).' })
  @ApiResponse({ status: 200, description: 'Lista de pacientes ativos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou invǭlido.' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPatientsQueryDto,
  ): Promise<PatientListItemDto[]> {
    return this.patientsService.list(user.userId, query.search);
  }
}
