import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { CreatePatientDto } from './dto/create-patient.dto.js';
import { PatientResponseDto } from './dto/patient-response.dto.js';
import { PatientsService } from './patients.service.js';

type PrismaMock = {
  patient: {
    create: ReturnType<typeof vi.fn>;
    findFirst: ReturnType<typeof vi.fn>;
    findMany: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    updateMany: ReturnType<typeof vi.fn>;
  };
};

function createPrismaMock(): PrismaMock {
  return {
    patient: {
      create: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
  };
}

async function validateCreatePatientDto(payload: Record<string, unknown>) {
  const dto = plainToInstance(CreatePatientDto, payload);
  return validate(dto);
}

describe('PatientsService', () => {
  let prisma: PrismaMock;
  let service: PatientsService;

  const userId = 'user-1';
  const createdAt = new Date('2026-01-01T00:00:00.000Z');
  const updatedAt = new Date('2026-01-01T00:00:00.000Z');
  const validPayload = {
    name: 'Maria Silva',
    cpf: '52998224725',
    phone: '(11) 99999-9999',
    birthDate: '1990-05-10',
    comorbidities: ['Hipertensão'],
  };

  beforeEach(() => {
    prisma = createPrismaMock();
    service = new PatientsService(prisma as unknown as PrismaService);
  });

  it('creates a patient linked to the authenticated user and returns response DTO (ID6)', async () => {
    prisma.patient.create.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        id: 'patient-1',
        isActive: true,
        chiefComplaint: null,
        clinicalHistory: null,
        createdAt,
        updatedAt,
        ...data,
      }),
    );

    const result = await service.create(userId, validPayload);

    expect(prisma.patient.create).toHaveBeenCalledWith({
      data: {
        userId,
        name: validPayload.name,
        cpf: validPayload.cpf,
        phone: validPayload.phone,
        birthDate: new Date(validPayload.birthDate),
        chiefComplaint: null,
        clinicalHistory: null,
        comorbidities: validPayload.comorbidities,
      },
    });
    expect(result).toBeInstanceOf(PatientResponseDto);
    expect(result).toEqual({
      id: 'patient-1',
      userId,
      name: validPayload.name,
      cpf: validPayload.cpf,
      phone: validPayload.phone,
      birthDate: new Date(validPayload.birthDate),
      chiefComplaint: null,
      clinicalHistory: null,
      comorbidities: validPayload.comorbidities,
      isActive: true,
      createdAt,
      updatedAt,
    });
  });

  it('rejects duplicate CPF in the same physiotherapist wallet with conflict', async () => {
    prisma.patient.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.10.1',
        meta: { target: ['userId', 'cpf'] },
      }),
    );

    await expect(service.create(userId, validPayload)).rejects.toThrow(
      new ConflictException('CPF já está em uso.'),
    );
  });

  it('allows the same CPF for a different physiotherapist', async () => {
    prisma.patient.create.mockImplementation(
      async ({ data }: { data: Record<string, unknown> }) => ({
        id: `patient-${data.userId as string}`,
        isActive: true,
        chiefComplaint: null,
        clinicalHistory: null,
        createdAt,
        updatedAt,
        ...data,
      }),
    );

    await expect(service.create('user-1', validPayload)).resolves.toMatchObject({
      userId: 'user-1',
      cpf: validPayload.cpf,
    });
    await expect(service.create('user-2', validPayload)).resolves.toMatchObject({
      userId: 'user-2',
      cpf: validPayload.cpf,
    });

    expect(prisma.patient.create).toHaveBeenCalledTimes(2);
    expect(prisma.patient.create).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ data: expect.objectContaining({ userId: 'user-1' }) }),
    );
    expect(prisma.patient.create).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ data: expect.objectContaining({ userId: 'user-2' }) }),
    );
  });

  it('always scopes patient operations by userId and returns DTO', async () => {
    prisma.patient.findFirst.mockResolvedValue({
      id: 'patient-1',
      userId: 'user-1',
      name: validPayload.name,
      cpf: validPayload.cpf,
      phone: validPayload.phone,
      birthDate: new Date(validPayload.birthDate),
      chiefComplaint: null,
      clinicalHistory: null,
      comorbidities: [],
      isActive: true,
      createdAt,
      updatedAt,
    });

    const result = await service.findOwnedById('user-1', 'patient-1');

    expect(prisma.patient.findFirst).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId: 'user-1' },
    });
    expect(result).toBeInstanceOf(PatientResponseDto);
  });

  it('lists only active patients for the authenticated user, scoped by owner (CA6/CA15)', async () => {
    prisma.patient.findMany.mockResolvedValue([
      {
        id: 'patient-1',
        userId: 'user-1',
        name: 'Ana Maria',
        cpf: '52998224725',
        phone: validPayload.phone,
        birthDate: new Date(validPayload.birthDate),
        chiefComplaint: null,
        clinicalHistory: null,
        comorbidities: [],
        isActive: true,
        createdAt,
        updatedAt,
      },
    ]);

    const result = await service.list('user-1');

    expect(prisma.patient.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    expect(result).toHaveLength(1);
    expect(result[0]).not.toHaveProperty('cpf');
    expect(result[0]).not.toHaveProperty('userId');
    expect(result[0]).toMatchObject({
      id: 'patient-1',
      name: 'Ana Maria',
      isActive: true,
    });
  });

  it('lists with partial case-insensitive name search and keeps owner/active filters (CA6)', async () => {
    prisma.patient.findMany.mockResolvedValue([]);

    await service.list('user-1', 'ana');

    expect(prisma.patient.findMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        isActive: true,
        name: { contains: 'ana', mode: 'insensitive' },
      },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('lists inactive patients when status is inactive, scoped by owner (CA9)', async () => {
    prisma.patient.findMany.mockResolvedValue([
      {
        id: 'patient-inactive',
        userId: 'user-1',
        name: 'Ana Inativa',
        cpf: '52998224725',
        phone: validPayload.phone,
        birthDate: new Date(validPayload.birthDate),
        chiefComplaint: null,
        clinicalHistory: null,
        comorbidities: [],
        isActive: false,
        createdAt,
        updatedAt,
      },
    ]);

    const result = await service.list('user-1', undefined, 'inactive');

    expect(prisma.patient.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', isActive: false },
      orderBy: { createdAt: 'desc' },
    });
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ id: 'patient-inactive', isActive: false });
  });

  it('findOne returns owned patient profile with clinical fields (CA5)', async () => {
    prisma.patient.findFirst.mockResolvedValue({
      id: 'patient-1',
      userId,
      name: validPayload.name,
      cpf: validPayload.cpf,
      phone: validPayload.phone,
      birthDate: new Date(validPayload.birthDate),
      chiefComplaint: 'Dor lombar',
      clinicalHistory: 'Cirurgia em 2020',
      comorbidities: ['Hipertensão'],
      isActive: true,
      createdAt,
      updatedAt,
    });

    const result = await service.findOne(userId, 'patient-1');

    expect(prisma.patient.findFirst).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId },
    });
    expect(result).toMatchObject({
      chiefComplaint: 'Dor lombar',
      clinicalHistory: 'Cirurgia em 2020',
      comorbidities: ['Hipertensão'],
    });
  });

  it('findOne throws NotFoundException when patient is not owned (CA8)', async () => {
    prisma.patient.findFirst.mockResolvedValue(null);

    await expect(service.findOne(userId, 'patient-other')).rejects.toThrow(
      new NotFoundException('Paciente não encontrado.'),
    );
    expect(prisma.patient.findFirst).toHaveBeenCalledWith({
      where: { id: 'patient-other', userId },
    });
  });

  it('update persists changes for owned patient using owner-scoped write and returns DTO (CA5/CA10)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 1 });
    prisma.patient.findFirst.mockResolvedValue({
      id: 'patient-1',
      userId,
      name: 'Ana Atualizada',
      cpf: '39053344705',
      phone: '(11) 98888-7777',
      birthDate: new Date('1991-01-01'),
      chiefComplaint: 'Dor cervical',
      clinicalHistory: 'Sem cirurgias',
      comorbidities: ['Diabetes'],
      isActive: true,
      createdAt,
      updatedAt,
    });

    const result = await service.update(userId, 'patient-1', {
      name: 'Ana Atualizada',
      cpf: '39053344705',
      phone: '(11) 98888-7777',
      birthDate: '1991-01-01',
      chiefComplaint: 'Dor cervical',
      clinicalHistory: 'Sem cirurgias',
      comorbidities: ['Diabetes'],
    });

    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId },
      data: {
        name: 'Ana Atualizada',
        cpf: '39053344705',
        phone: '(11) 98888-7777',
        birthDate: new Date('1991-01-01'),
        chiefComplaint: 'Dor cervical',
        clinicalHistory: 'Sem cirurgias',
        comorbidities: ['Diabetes'],
      },
    });
    expect(prisma.patient.findFirst).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId },
    });
    expect(prisma.patient.update).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      name: 'Ana Atualizada',
      cpf: '39053344705',
      chiefComplaint: 'Dor cervical',
      clinicalHistory: 'Sem cirurgias',
      comorbidities: ['Diabetes'],
    });
  });

  it('update throws NotFoundException for patient of another physiotherapist and scopes write by userId (CA8/R1)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.update(userId, 'patient-other', { name: 'X' })).rejects.toThrow(
      new NotFoundException('Paciente não encontrado.'),
    );
    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-other', userId },
      data: { name: 'X' },
    });
    expect(prisma.patient.findFirst).not.toHaveBeenCalled();
    expect(prisma.patient.update).not.toHaveBeenCalled();
  });

  it('update rejects duplicate CPF in same wallet with ConflictException (CA3/CA10)', async () => {
    prisma.patient.updateMany.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.10.1',
        meta: { target: ['userId', 'cpf'] },
      }),
    );

    await expect(service.update(userId, 'patient-1', { cpf: '39053344705' })).rejects.toThrow(
      new ConflictException('CPF já está em uso.'),
    );
    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId },
      data: { cpf: '39053344705' },
    });
    expect(prisma.patient.findFirst).not.toHaveBeenCalled();
  });

  it('update rejects empty body with BadRequestException (R1-S2)', async () => {
    await expect(service.update(userId, 'patient-1', {})).rejects.toThrow(
      new BadRequestException('Nenhum campo informado para atualização.'),
    );
    expect(prisma.patient.updateMany).not.toHaveBeenCalled();
    expect(prisma.patient.findFirst).not.toHaveBeenCalled();
  });

  it('inactivate marks owned patient as inactive without physical delete and returns DTO (CA9/RN09)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 1 });
    prisma.patient.findFirst.mockResolvedValue({
      id: 'patient-1',
      userId,
      name: validPayload.name,
      cpf: validPayload.cpf,
      phone: validPayload.phone,
      birthDate: new Date(validPayload.birthDate),
      chiefComplaint: null,
      clinicalHistory: null,
      comorbidities: [],
      isActive: false,
      createdAt,
      updatedAt,
    });

    const result = await service.inactivate(userId, 'patient-1');

    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId },
      data: { isActive: false },
    });
    expect(prisma.patient.findFirst).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId },
    });
    expect(prisma.patient.delete).toBeUndefined();
    expect(prisma.patient.deleteMany).toBeUndefined();
    expect(result).toBeInstanceOf(PatientResponseDto);
    expect(result.isActive).toBe(false);
  });

  it('inactivate throws NotFoundException for patient of another physiotherapist (CA8)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.inactivate(userId, 'patient-other')).rejects.toThrow(
      new NotFoundException('Paciente não encontrado.'),
    );
    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-other', userId },
      data: { isActive: false },
    });
    expect(prisma.patient.findFirst).not.toHaveBeenCalled();
  });

  it('reactivate marks owned patient as active and returns DTO (CA9)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 1 });
    prisma.patient.findFirst.mockResolvedValue({
      id: 'patient-1',
      userId,
      name: validPayload.name,
      cpf: validPayload.cpf,
      phone: validPayload.phone,
      birthDate: new Date(validPayload.birthDate),
      chiefComplaint: null,
      clinicalHistory: null,
      comorbidities: [],
      isActive: true,
      createdAt,
      updatedAt,
    });

    const result = await service.reactivate(userId, 'patient-1');

    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId },
      data: { isActive: true },
    });
    expect(prisma.patient.findFirst).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId },
    });
    expect(result).toBeInstanceOf(PatientResponseDto);
    expect(result.isActive).toBe(true);
  });

  it('reactivate throws NotFoundException for patient of another physiotherapist (CA8)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.reactivate(userId, 'patient-other')).rejects.toThrow(
      new NotFoundException('Paciente não encontrado.'),
    );
    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-other', userId },
      data: { isActive: true },
    });
    expect(prisma.patient.findFirst).not.toHaveBeenCalled();
  });
});

describe('CreatePatientDto validation', () => {
  const validPayload = {
    name: 'Maria Silva',
    cpf: '52998224725',
    phone: '(11) 99999-9999',
    birthDate: '1990-05-10',
    comorbidities: ['Hipertensão'],
  };

  it('rejects missing required fields and identifies each one', async () => {
    const errors = await validateCreatePatientDto({
      name: '',
      cpf: '',
      phone: '',
      birthDate: '',
    });

    const invalidFields = errors.map((error) => error.property);
    expect(invalidFields).toEqual(
      expect.arrayContaining(['name', 'cpf', 'phone', 'birthDate']),
    );
    const nameError = errors.find((error) => error.property === 'name');
    const phoneError = errors.find((error) => error.property === 'phone');
    const birthDateError = errors.find((error) => error.property === 'birthDate');
    expect(Object.values(nameError?.constraints ?? {})).toContain('Nome é obrigatório.');
    expect(Object.values(phoneError?.constraints ?? {})).toContain('Telefone é obrigatório.');
    expect(Object.values(birthDateError?.constraints ?? {})).toContain(
      'Data de nascimento é obrigatória.',
    );
  });

  it('rejects CPF with invalid checksum with a CPF-specific error', async () => {
    const errors = await validateCreatePatientDto({
      ...validPayload,
      cpf: '52998224724',
    });

    const cpfError = errors.find((error) => error.property === 'cpf');
    expect(cpfError).toBeDefined();
    expect(Object.values(cpfError?.constraints ?? {})).toContain('CPF inválido.');
  });

  it('rejects CPF with invalid format with a CPF-specific error', async () => {
    const errors = await validateCreatePatientDto({
      ...validPayload,
      cpf: '123',
    });

    const cpfError = errors.find((error) => error.property === 'cpf');
    expect(cpfError).toBeDefined();
    expect(Object.values(cpfError?.constraints ?? {})).toContain('CPF inválido.');
  });

  it('rejects CPF with repeated digits', async () => {
    const errors = await validateCreatePatientDto({
      ...validPayload,
      cpf: '11111111111',
    });

    const cpfError = errors.find((error) => error.property === 'cpf');
    expect(cpfError).toBeDefined();
    expect(Object.values(cpfError?.constraints ?? {})).toContain('CPF inválido.');
  });

  it('rejects future birthDate', async () => {
    const errors = await validateCreatePatientDto({
      ...validPayload,
      birthDate: '2999-01-01',
    });

    const birthDateError = errors.find((error) => error.property === 'birthDate');
    expect(birthDateError).toBeDefined();
    expect(Object.values(birthDateError?.constraints ?? {})).toContain(
      'Data de nascimento não pode ser futura.',
    );
  });

  it('accepts a valid payload', async () => {
    const errors = await validateCreatePatientDto(validPayload);
    expect(errors).toHaveLength(0);
  });
});
