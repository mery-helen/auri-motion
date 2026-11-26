import { INestApplication, ValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { Role } from '../../../generated/prisma/client.js';
import { AllExceptionsFilter } from '../../common/filters/all-exceptions.filter.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { TransformInterceptor } from '../../common/interceptors/transform.interceptor.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { JwtStrategy } from '../auth/strategies/jwt.strategy.js';
import { PatientsModule } from './patients.module.js';

type PrismaMock = {
  patient: {
    create: ReturnType<typeof vi.fn>;
    findFirst: ReturnType<typeof vi.fn>;
  };
};

function createPrismaMock(): PrismaMock {
  return {
    patient: {
      create: vi.fn(),
      findFirst: vi.fn(),
    },
  };
}

function createConfigServiceMock() {
  const values: Record<string, string> = {
    JWT_SECRET: 'test-secret',
    JWT_EXPIRES_IN: '3600',
  };

  return {
    get: vi.fn((key: string) => values[key]),
    getOrThrow: vi.fn((key: string) => values[key]),
  };
}

describe('PatientsController (Tarefa 5)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaMock;
  let jwtService: JwtService;

  const createdAt = new Date('2026-01-01T00:00:00.000Z');
  const updatedAt = new Date('2026-01-01T00:00:00.000Z');
  const validPayload = {
    name: 'Maria Silva',
    cpf: '52998224725',
    phone: '(11) 99999-9999',
    birthDate: '1990-05-10',
    comorbidities: ['Hipertensão'],
  };

  async function authHeader(userId = 'user-1', role: Role = Role.CUSTOMER) {
    const token = await jwtService.signAsync(
      { sub: userId, role },
      { secret: 'test-secret', expiresIn: 3600 },
    );
    return { Authorization: `Bearer ${token}` };
  }

  beforeEach(async () => {
    prisma = createPrismaMock();

    const moduleRef = await Test.createTestingModule({
      imports: [PatientsModule, PassportModule.register({ defaultStrategy: 'jwt' })],
      providers: [
        JwtStrategy,
        JwtService,
        { provide: ConfigService, useValue: createConfigServiceMock() },
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        { provide: APP_GUARD, useClass: RolesGuard },
        { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        {
          provide: APP_PIPE,
          useValue: new ValidationPipe({
            transform: true,
            whitelist: true,
            forbidNonWhitelisted: true,
          }),
        },
      ],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();

    jwtService = moduleRef.get(JwtService);

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('POST /patients creates a patient linked to the authenticated user (CA1)', async () => {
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

    const response = await request(app.getHttpServer())
      .post('/patients')
      .set(await authHeader('user-1'))
      .send(validPayload)
      .expect(201);

    expect(response.body.data).toEqual({
      id: 'patient-1',
      userId: 'user-1',
      name: validPayload.name,
      cpf: validPayload.cpf,
      phone: validPayload.phone,
      birthDate: new Date(validPayload.birthDate).toISOString(),
      chiefComplaint: null,
      clinicalHistory: null,
      comorbidities: validPayload.comorbidities,
      isActive: true,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    });
    expect(prisma.patient.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'user-1', cpf: validPayload.cpf }),
      }),
    );
  });

  it('POST /patients rejects CPF with invalid checksum with exact CPF error (CA2)', async () => {
    const response = await request(app.getHttpServer())
      .post('/patients')
      .set(await authHeader())
      .send({ ...validPayload, cpf: '52998224724' })
      .expect(400);

    expect(response.body.erro).toContain('CPF inválido.');
    expect(prisma.patient.create).not.toHaveBeenCalled();
  });

  it('POST /patients rejects CPF with invalid format with exact CPF error (CA2)', async () => {
    const response = await request(app.getHttpServer())
      .post('/patients')
      .set(await authHeader())
      .send({ ...validPayload, cpf: '123.456.789-00' })
      .expect(400);

    expect(response.body.erro).toContain('CPF inválido.');
    expect(prisma.patient.create).not.toHaveBeenCalled();
  });

  it('POST /patients rejects CPF with repeated digits (CA2)', async () => {
    const response = await request(app.getHttpServer())
      .post('/patients')
      .set(await authHeader())
      .send({ ...validPayload, cpf: '11111111111' })
      .expect(400);

    expect(response.body.erro).toContain('CPF inválido.');
    expect(prisma.patient.create).not.toHaveBeenCalled();
  });

  it('POST /patients rejects missing required fields and identifies them (CA4)', async () => {
    const response = await request(app.getHttpServer())
      .post('/patients')
      .set(await authHeader())
      .send({ name: '', cpf: '', phone: '', birthDate: '' })
      .expect(400);

    expect(response.body.erro).toEqual(
      expect.arrayContaining([
        'Nome é obrigatório.',
        'CPF é obrigatório.',
        'Telefone é obrigatório.',
        'Data de nascimento é obrigatória.',
        'CPF inválido.',
        'Data de nascimento inválida.',
      ]),
    );
    expect(prisma.patient.create).not.toHaveBeenCalled();
  });

  it('POST /patients rejects duplicate CPF in the same wallet with exact 409 message (CA3)', async () => {
    const { Prisma } = await import('../../../generated/prisma/client.js');
    prisma.patient.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.10.1',
        meta: { target: ['userId', 'cpf'] },
      }),
    );

    const response = await request(app.getHttpServer())
      .post('/patients')
      .set(await authHeader('user-1'))
      .send(validPayload)
      .expect(409);

    expect(response.body.erro).toBe('CPF já está em uso.');
  });

  it('POST /patients rejects userId in body (forbidNonWhitelisted/CA15)', async () => {
    const response = await request(app.getHttpServer())
      .post('/patients')
      .set(await authHeader('user-1'))
      .send({ ...validPayload, userId: 'user-evil' })
      .expect(400);

    expect(response.body.erro).toEqual(
      expect.arrayContaining([expect.stringContaining('userId')]),
    );
    expect(prisma.patient.create).not.toHaveBeenCalled();
  });

  it('POST /patients allows same CPF for another physiotherapist (CA3)', async () => {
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

    await request(app.getHttpServer())
      .post('/patients')
      .set(await authHeader('user-1'))
      .send(validPayload)
      .expect(201);

    await request(app.getHttpServer())
      .post('/patients')
      .set(await authHeader('user-2'))
      .send(validPayload)
      .expect(201);

    expect(prisma.patient.create).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ data: expect.objectContaining({ userId: 'user-1' }) }),
    );
    expect(prisma.patient.create).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ data: expect.objectContaining({ userId: 'user-2' }) }),
    );
  });

  it('POST /patients requires authentication', async () => {
    await request(app.getHttpServer()).post('/patients').send(validPayload).expect(401);
    expect(prisma.patient.create).not.toHaveBeenCalled();
  });
});
