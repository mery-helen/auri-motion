import { ConflictException, Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { PatientListItemDto } from './dto/patient-list-item.dto.js';
import { PatientResponseDto } from './dto/patient-response.dto.js';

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

  async list(userId: string, search?: string): Promise<PatientListItemDto[]> {
    const normalizedSearch = search?.trim();

    const patients = await this.prisma.patient.findMany({
      where: {
        userId,
        isActive: true,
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
}
