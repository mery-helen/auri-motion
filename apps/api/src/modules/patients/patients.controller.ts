import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiParam, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { ListPatientsQueryDto } from './dto/list-patients-query.dto.js';
import { PatientListItemDto } from './dto/patient-list-item.dto.js';
import { PatientResponseDto } from './dto/patient-response.dto.js';
import { UpdatePatientDto } from './dto/update-patient.dto.js';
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
  @ApiOperation({ summary: 'Lista pacientes da carteira do fisioterapeuta por status.' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Busca parcial por nome (case-insensitive).' })
  @ApiQuery({ name: 'status', required: false, enum: ['active', 'inactive'], description: 'Filtra por status; padrão active.' })
  @ApiResponse({ status: 200, description: 'Lista de pacientes filtrada por status.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListPatientsQueryDto,
  ): Promise<PatientListItemDto[]> {
    return this.patientsService.list(user.userId, query.search, query.status);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtém o perfil de um paciente do fisioterapeuta.' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, description: 'Perfil do paciente.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 404, description: 'Paciente não encontrado.' })
  findOne(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<PatientResponseDto> {
    return this.patientsService.findOne(user.userId, id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Atualiza os dados de um paciente do fisioterapeuta.' })
  @ApiParam({ name: 'id', type: String })
  @ApiBody({ type: UpdatePatientDto })
  @ApiResponse({ status: 200, description: 'Paciente atualizado com sucesso.' })
  @ApiResponse({ status: 400, description: 'Dados inválidos.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 404, description: 'Paciente não encontrado.' })
  @ApiResponse({ status: 409, description: 'CPF já está em uso.' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdatePatientDto,
  ): Promise<PatientResponseDto> {
    return this.patientsService.update(user.userId, id, dto);
  }

  @Patch(':id/inactivate')
  @ApiOperation({ summary: 'Inativa um paciente da carteira do fisioterapeuta.' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, description: 'Paciente inativado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 404, description: 'Paciente não encontrado.' })
  inactivate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<PatientResponseDto> {
    return this.patientsService.inactivate(user.userId, id);
  }

  @Patch(':id/reactivate')
  @ApiOperation({ summary: 'Reativa um paciente da carteira do fisioterapeuta.' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: 200, description: 'Paciente reativado com sucesso.' })
  @ApiResponse({ status: 401, description: 'Token ausente ou inválido.' })
  @ApiResponse({ status: 404, description: 'Paciente não encontrado.' })
  reactivate(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<PatientResponseDto> {
    return this.patientsService.reactivate(user.userId, id);
  }
}
