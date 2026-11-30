import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { PatientListItemDto } from './dto/patient-list-item.dto.js';
import { PatientResponseDto } from './dto/patient-response.dto.js';
import { UpdatePatientDto } from './dto/update-patient.dto.js';

@Injectable()
export class PatientsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreatePatientDto): Promise<PatientResponseDto> {
    try {
      const patient = await this.prisma.patient.create({
        data: {
          userId,
          name: dto.name,
          cpf: dto.cpf,
          phone: dto.phone,
          birthDate: new Date(dto.birthDate),
          chiefComplaint: dto.chiefComplaint ?? null,
          clinicalHistory: dto.clinicalHistory ?? null,
          comorbidities: dto.comorbidities ?? [],
        },
      });
      return PatientResponseDto.fromEntity(patient);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('CPF já está em uso.');
      }
      throw error;
    }
  }

  async list(
    userId: string,
    search?: string,
    status: 'active' | 'inactive' = 'active',
  ): Promise<PatientListItemDto[]> {
    const normalizedSearch = search?.trim();
    const isActive = status !== 'inactive';

    const patients = await this.prisma.patient.findMany({
      where: {
        userId,
        isActive,
        ...(normalizedSearch
          ? { name: { contains: normalizedSearch, mode: 'insensitive' } }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    return patients.map((patient) => PatientListItemDto.fromEntity(patient));
  }

  async findOwnedById(userId: string, patientId: string): Promise<PatientResponseDto | null> {
    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, userId },
    });
    return patient ? PatientResponseDto.fromEntity(patient) : null;
  }

  async findOne(userId: string, patientId: string): Promise<PatientResponseDto> {
    const patient = await this.findOwnedById(userId, patientId);
    if (!patient) {
      throw new NotFoundException('Paciente não encontrado.');
    }
    return patient;
  }

  async update(
    userId: string,
    patientId: string,
    dto: UpdatePatientDto,
  ): Promise<PatientResponseDto> {
    const data: Prisma.PatientUpdateManyMutationInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.cpf !== undefined) data.cpf = dto.cpf;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.birthDate !== undefined) data.birthDate = new Date(dto.birthDate);
    if (dto.chiefComplaint !== undefined) data.chiefComplaint = dto.chiefComplaint ?? null;
    if (dto.clinicalHistory !== undefined) data.clinicalHistory = dto.clinicalHistory ?? null;
    if (dto.comorbidities !== undefined) data.comorbidities = dto.comorbidities;

    if (Object.keys(data).length === 0) {
      throw new BadRequestException('Nenhum campo informado para atualização.');
    }

    try {
      const { count } = await this.prisma.patient.updateMany({
        where: { id: patientId, userId },
        data,
      });
      if (count === 0) {
        throw new NotFoundException('Paciente não encontrado.');
      }

      const patient = await this.prisma.patient.findFirst({
        where: { id: patientId, userId },
      });
      if (!patient) {
        throw new NotFoundException('Paciente não encontrado.');
      }
      return PatientResponseDto.fromEntity(patient);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('CPF já está em uso.');
      }
      throw error;
    }
  }

  async inactivate(userId: string, patientId: string): Promise<PatientResponseDto> {
    // TODO #3 / #4: RN09 (bloqueio por atendimentos/cobranças vinculados) só passa a valer quando US03 (#3) e US04 (#4) existirem
    return this.setActiveStatus(userId, patientId, false);
  }

  async reactivate(userId: string, patientId: string): Promise<PatientResponseDto> {
    // TODO #3 / #4: RN09 (bloqueio por atendimentos/cobranças vinculados) só passa a valer quando US03 (#3) e US04 (#4) existirem
    return this.setActiveStatus(userId, patientId, true);
  }

  private async setActiveStatus(
    userId: string,
    patientId: string,
    isActive: boolean,
  ): Promise<PatientResponseDto> {
    const { count } = await this.prisma.patient.updateMany({
      where: { id: patientId, userId },
      data: { isActive },
    });
    if (count === 0) {
      throw new NotFoundException('Paciente não encontrado.');
    }

    const patient = await this.prisma.patient.findFirst({
      where: { id: patientId, userId },
    });
    if (!patient) {
      throw new NotFoundException('Paciente não encontrado.');
    }
    return PatientResponseDto.fromEntity(patient);
  }
}
