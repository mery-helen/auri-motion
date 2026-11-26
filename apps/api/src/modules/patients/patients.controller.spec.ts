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

describe('PatientsController (Tarefa 6 - GET /patients)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaMock;
  let jwtService: JwtService;

  const createdAt = new Date('2026-01-01T00:00:00.000Z');
  const updatedAt = new Date('2026-01-01T00:00:00.000Z');

  async function authHeader(userId = 'user-1', role: Role = Role.CUSTOMER) {
    const token = await jwtService.signAsync(
      { sub: userId, role },
      { secret: 'test-secret', expiresIn: 3600 },
    );
    return { Authorization: `Bearer ${token}` };
  }

  function patientEntity(overrides: Partial<Record<string, unknown>> = {}) {
    return {
      id: 'patient-1',
      userId: 'user-1',
      name: 'Ana Maria',
      cpf: '52998224725',
      phone: '(11) 99999-9999',
      birthDate: new Date('1990-05-10T00:00:00.000Z'),
      chiefComplaint: null,
      clinicalHistory: null,
      comorbidities: [],
      isActive: true,
      createdAt,
      updatedAt,
      ...overrides,
    };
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

  it('GET /patients returns only active patients owned by the authenticated user and omits cpf (CA6)', async () => {
    prisma.patient.findMany.mockResolvedValue([
      patientEntity({ id: 'p1', userId: 'user-1', name: 'Ana Maria', cpf: '52998224725' }),
      patientEntity({ id: 'p2', userId: 'user-1', name: 'Bruno', cpf: '39053344705' }),
    ]);

    const response = await request(app.getHttpServer())
      .get('/patients')
      .set(await authHeader('user-1'))
      .expect(200);

    expect(prisma.patient.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    expect(response.body.data).toEqual([
      {
        id: 'p1',
        name: 'Ana Maria',
        phone: '(11) 99999-9999',
        birthDate: new Date('1990-05-10T00:00:00.000Z').toISOString(),
        chiefComplaint: null,
        clinicalHistory: null,
        comorbidities: [],
        isActive: true,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
      },
      {
        id: 'p2',
        name: 'Bruno',
        phone: '(11) 99999-9999',
        birthDate: new Date('1990-05-10T00:00:00.000Z').toISOString(),
        chiefComplaint: null,
        clinicalHistory: null,
        comorbidities: [],
        isActive: true,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
      },
    ]);
    expect(response.body.data[0]).not.toHaveProperty('cpf');
    expect(response.body.data[0]).not.toHaveProperty('userId');
    expect(response.body.data[1]).not.toHaveProperty('cpf');
    expect(response.body.data[1]).not.toHaveProperty('userId');
  });

  it('GET /patients returns only patients owned by the authenticated physiotherapist in a two-user scenario (CA6/CA15)', async () => {
    const allPatients = [
      patientEntity({ id: 'p1', userId: 'user-1', name: 'Ana' }),
      patientEntity({ id: 'p2', userId: 'user-2', name: 'Bruno' }),
    ];
    prisma.patient.findMany.mockImplementation(async ({ where }: { where: { userId: string; isActive: boolean } }) =>
      allPatients.filter((patient) => patient.userId === where.userId && patient.isActive === where.isActive),
    );

    const responseUser1 = await request(app.getHttpServer())
      .get('/patients')
      .set(await authHeader('user-1'))
      .expect(200);
    const responseUser2 = await request(app.getHttpServer())
      .get('/patients')
      .set(await authHeader('user-2'))
      .expect(200);

    expect(prisma.patient.findMany).toHaveBeenNthCalledWith(1, {
      where: { userId: 'user-1', isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    expect(prisma.patient.findMany).toHaveBeenNthCalledWith(2, {
      where: { userId: 'user-2', isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    expect(responseUser1.body.data).toHaveLength(1);
    expect(responseUser1.body.data[0]).toMatchObject({ id: 'p1', name: 'Ana' });
    expect(responseUser1.body.data.map((p: { id: string }) => p.id)).not.toContain('p2');

    expect(responseUser2.body.data).toHaveLength(1);
    expect(responseUser2.body.data[0]).toMatchObject({ id: 'p2', name: 'Bruno' });
    expect(responseUser2.body.data.map((p: { id: string }) => p.id)).not.toContain('p1');
  });

  it('GET /patients?search=ana filters by partial case-insensitive name and keeps owner/active filters (CA6)', async () => {
    prisma.patient.findMany.mockResolvedValue([
      patientEntity({ id: 'p1', userId: 'user-1', name: 'Ana Maria' }),
    ]);

    await request(app.getHttpServer())
      .get('/patients?search=ana')
      .set(await authHeader('user-1'))
      .expect(200);

    expect(prisma.patient.findMany).toHaveBeenCalledWith({
      where: {
        userId: 'user-1',
        isActive: true,
        name: { contains: 'ana', mode: 'insensitive' },
      },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('GET /patients does not include inactive patients in the response (CA6)', async () => {
    const allPatients = [
      patientEntity({ id: 'p-active', userId: 'user-1', name: 'Ativo', isActive: true }),
      patientEntity({ id: 'p-inactive', userId: 'user-1', name: 'Inativo', isActive: false }),
    ];
    prisma.patient.findMany.mockImplementation(async ({ where }: { where: { userId: string; isActive: boolean } }) =>
      allPatients.filter((patient) => patient.userId === where.userId && patient.isActive === where.isActive),
    );

    const response = await request(app.getHttpServer())
      .get('/patients')
      .set(await authHeader('user-1'))
      .expect(200);

    expect(prisma.patient.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({ id: 'p-active', name: 'Ativo' });
    expect(response.body.data.map((p: { id: string }) => p.id)).not.toContain('p-inactive');
  });

  it('GET /patients returns empty array when user has no active patients', async () => {
    prisma.patient.findMany.mockResolvedValue([]);

    const response = await request(app.getHttpServer())
      .get('/patients')
      .set(await authHeader('user-1'))
      .expect(200);

    expect(response.body.data).toEqual([]);
  });

  it('GET /patients requires authentication', async () => {
    await request(app.getHttpServer()).get('/patients').expect(401);
    expect(prisma.patient.findMany).not.toHaveBeenCalled();
  });
});

describe('PatientsController (Tarefa 7 - GET /patients/:id e PUT /patients/:id)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaMock;
  let jwtService: JwtService;

  const createdAt = new Date('2026-01-01T00:00:00.000Z');
  const updatedAt = new Date('2026-01-02T00:00:00.000Z');

  async function authHeader(userId = 'user-1', role: Role = Role.CUSTOMER) {
    const token = await jwtService.signAsync(
      { sub: userId, role },
      { secret: 'test-secret', expiresIn: 3600 },
    );
    return { Authorization: `Bearer ${token}` };
  }

  function patientEntity(overrides: Partial<Record<string, unknown>> = {}) {
    return {
      id: 'patient-1',
      userId: 'user-1',
      name: 'Ana Maria',
      cpf: '52998224725',
      phone: '(11) 99999-9999',
      birthDate: new Date('1990-05-10T00:00:00.000Z'),
      chiefComplaint: 'Dor lombar',
      clinicalHistory: 'Cirurgia em 2020',
      comorbidities: ['Hipertensão'],
      isActive: true,
      createdAt,
      updatedAt,
      ...overrides,
    };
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

  it('GET /patients/:id returns patient with comorbidities, chiefComplaint and clinicalHistory (CA5)', async () => {
    prisma.patient.findFirst.mockResolvedValue(patientEntity());

    const response = await request(app.getHttpServer())
      .get('/patients/patient-1')
      .set(await authHeader('user-1'))
      .expect(200);

    expect(prisma.patient.findFirst).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId: 'user-1' },
    });
    expect(response.body.data).toEqual({
      id: 'patient-1',
      userId: 'user-1',
      name: 'Ana Maria',
      cpf: '52998224725',
      phone: '(11) 99999-9999',
      birthDate: new Date('1990-05-10T00:00:00.000Z').toISOString(),
      chiefComplaint: 'Dor lombar',
      clinicalHistory: 'Cirurgia em 2020',
      comorbidities: ['Hipertensão'],
      isActive: true,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    });
  });

  it('GET /patients/:id returns 404 without data when patient belongs to another physiotherapist (CA8)', async () => {
    prisma.patient.findFirst.mockResolvedValue(null);

    const response = await request(app.getHttpServer())
      .get('/patients/patient-of-other')
      .set(await authHeader('user-1'))
      .expect(404);

    expect(prisma.patient.findFirst).toHaveBeenCalledWith({
      where: { id: 'patient-of-other', userId: 'user-1' },
    });
    expect(response.body.erro).toBeDefined();
    expect(response.body.data).toBeUndefined();
    expect(JSON.stringify(response.body)).not.toContain('52998224725');
    expect(JSON.stringify(response.body)).not.toContain('Ana Maria');
  });

  it('PUT /patients/:id persists changes and profile reflects them (CA5/CA10)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 1 });
    prisma.patient.findFirst.mockResolvedValue({
      ...patientEntity(),
      name: 'Ana Atualizada',
      cpf: '39053344705',
      phone: '(11) 98888-7777',
      birthDate: new Date('1991-01-01T00:00:00.000Z'),
      chiefComplaint: 'Dor cervical',
      clinicalHistory: 'Sem cirurgias',
      comorbidities: ['Diabetes'],
      updatedAt,
    });

    const payload = {
      name: 'Ana Atualizada',
      cpf: '39053344705',
      phone: '(11) 98888-7777',
      birthDate: '1991-01-01',
      chiefComplaint: 'Dor cervical',
      clinicalHistory: 'Sem cirurgias',
      comorbidities: ['Diabetes'],
    };

    const response = await request(app.getHttpServer())
      .put('/patients/patient-1')
      .set(await authHeader('user-1'))
      .send(payload)
      .expect(200);

    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId: 'user-1' },
      data: expect.objectContaining({
        name: 'Ana Atualizada',
        cpf: '39053344705',
        phone: '(11) 98888-7777',
        chiefComplaint: 'Dor cervical',
        clinicalHistory: 'Sem cirurgias',
        comorbidities: ['Diabetes'],
      }),
    });
    expect(prisma.patient.findFirst).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId: 'user-1' },
    });
    expect(response.body.data).toMatchObject({
      id: 'patient-1',
      userId: 'user-1',
      name: 'Ana Atualizada',
      cpf: '39053344705',
      chiefComplaint: 'Dor cervical',
      clinicalHistory: 'Sem cirurgias',
      comorbidities: ['Diabetes'],
    });
  });

  it('PUT /patients/:id returns 404 when patient belongs to another physiotherapist and scopes write by userId (CA8/R1)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 0 });

    const response = await request(app.getHttpServer())
      .put('/patients/patient-of-other')
      .set(await authHeader('user-1'))
      .send({ name: 'Tentativa' })
      .expect(404);

    expect(response.body.erro).toBeDefined();
    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-of-other', userId: 'user-1' },
      data: expect.objectContaining({ name: 'Tentativa' }),
    });
    expect(prisma.patient.findFirst).not.toHaveBeenCalled();
    expect(prisma.patient.update).not.toHaveBeenCalled();
  });

  it('PUT /patients/:id rejects invalid CPF with 400 (CA2/CA10)', async () => {
    prisma.patient.findFirst.mockResolvedValue(patientEntity());

    const response = await request(app.getHttpServer())
      .put('/patients/patient-1')
      .set(await authHeader('user-1'))
      .send({ cpf: '52998224724' })
      .expect(400);

    expect(response.body.erro).toContain('CPF inválido.');
    expect(prisma.patient.update).not.toHaveBeenCalled();
  });

  it('PUT /patients/:id rejects duplicate CPF in wallet with 409 (CA3/CA10)', async () => {
    const { Prisma } = await import('../../../generated/prisma/client.js');
    prisma.patient.updateMany.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
        code: 'P2002',
        clientVersion: '7.10.1',
        meta: { target: ['userId', 'cpf'] },
      }),
    );

    const response = await request(app.getHttpServer())
      .put('/patients/patient-1')
      .set(await authHeader('user-1'))
      .send({ cpf: '39053344705' })
      .expect(409);

    expect(response.body.erro).toBe('CPF já está em uso.');
    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId: 'user-1' },
      data: expect.objectContaining({ cpf: '39053344705' }),
    });
  });

  it('PUT /patients/:id rejects empty body with 400 (R1-S2)', async () => {
    const response = await request(app.getHttpServer())
      .put('/patients/patient-1')
      .set(await authHeader('user-1'))
      .send({})
      .expect(400);

    expect(response.body.erro).toBe('Nenhum campo informado para atualização.');
    expect(prisma.patient.updateMany).not.toHaveBeenCalled();
  });
});

describe('PatientsController (Tarefa 8 - PATCH /patients/:id/inactivate e /reactivate)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaMock;
  let jwtService: JwtService;

  const createdAt = new Date('2026-01-01T00:00:00.000Z');
  const updatedAt = new Date('2026-01-02T00:00:00.000Z');

  async function authHeader(userId = 'user-1', role: Role = Role.CUSTOMER) {
    const token = await jwtService.signAsync(
      { sub: userId, role },
      { secret: 'test-secret', expiresIn: 3600 },
    );
    return { Authorization: `Bearer ${token}` };
  }

  function patientEntity(overrides: Partial<Record<string, unknown>> = {}) {
    return {
      id: 'patient-1',
      userId: 'user-1',
      name: 'Ana Maria',
      cpf: '52998224725',
      phone: '(11) 99999-9999',
      birthDate: new Date('1990-05-10T00:00:00.000Z'),
      chiefComplaint: null,
      clinicalHistory: null,
      comorbidities: [],
      isActive: true,
      createdAt,
      updatedAt,
      ...overrides,
    };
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

  it('PATCH /patients/:id/inactivate inactivates owned patient and it disappears from active listing without physical delete (CA6/CA9/RN09)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 1 });
    prisma.patient.findFirst.mockResolvedValue(patientEntity({ isActive: false }));

    const inactiveResponse = await request(app.getHttpServer())
      .patch('/patients/patient-1/inactivate')
      .set(await authHeader('user-1'))
      .expect(200);

    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId: 'user-1' },
      data: { isActive: false },
    });
    expect(inactiveResponse.body.data).toMatchObject({
      id: 'patient-1',
      userId: 'user-1',
      isActive: false,
    });

    // Registro permanece no banco (sem delete); listagem de ativos não o inclui
    expect(prisma.patient.delete).toBeUndefined();
    expect(prisma.patient.deleteMany).toBeUndefined();

    const activePatients = [patientEntity({ id: 'p2', name: 'Bruno' })];
    prisma.patient.findMany.mockImplementation(async ({ where }: { where: { userId: string; isActive: boolean } }) =>
      activePatients.filter((p) => p.userId === where.userId && p.isActive === where.isActive),
    );

    const listResponse = await request(app.getHttpServer())
      .get('/patients')
      .set(await authHeader('user-1'))
      .expect(200);

    expect(prisma.patient.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    expect(listResponse.body.data.map((p: { id: string }) => p.id)).not.toContain('patient-1');
  });

  it('PATCH /patients/:id/reactivate returns patient to active listing (CA9)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 1 });
    prisma.patient.findFirst.mockResolvedValue(patientEntity({ isActive: true }));

    const reactivateResponse = await request(app.getHttpServer())
      .patch('/patients/patient-1/reactivate')
      .set(await authHeader('user-1'))
      .expect(200);

    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-1', userId: 'user-1' },
      data: { isActive: true },
    });
    expect(reactivateResponse.body.data).toMatchObject({
      id: 'patient-1',
      userId: 'user-1',
      isActive: true,
    });

    prisma.patient.findMany.mockResolvedValue([patientEntity({ id: 'patient-1', isActive: true })]);

    const listResponse = await request(app.getHttpServer())
      .get('/patients')
      .set(await authHeader('user-1'))
      .expect(200);

    expect(listResponse.body.data.map((p: { id: string }) => p.id)).toContain('patient-1');
  });

  it('PATCH /patients/:id/inactivate returns 404 for patient of another physiotherapist (CA8)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 0 });

    const response = await request(app.getHttpServer())
      .patch('/patients/patient-of-other/inactivate')
      .set(await authHeader('user-1'))
      .expect(404);

    expect(response.body.erro).toBeDefined();
    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-of-other', userId: 'user-1' },
      data: { isActive: false },
    });
    expect(prisma.patient.findFirst).not.toHaveBeenCalled();
  });

  it('PATCH /patients/:id/reactivate returns 404 for patient of another physiotherapist (CA8)', async () => {
    prisma.patient.updateMany.mockResolvedValue({ count: 0 });

    const response = await request(app.getHttpServer())
      .patch('/patients/patient-of-other/reactivate')
      .set(await authHeader('user-1'))
      .expect(404);

    expect(response.body.erro).toBeDefined();
    expect(prisma.patient.updateMany).toHaveBeenCalledWith({
      where: { id: 'patient-of-other', userId: 'user-1' },
      data: { isActive: true },
    });
    expect(prisma.patient.findFirst).not.toHaveBeenCalled();
  });

  it('PATCH inactivate/reactivate requires authentication', async () => {
    await request(app.getHttpServer()).patch('/patients/patient-1/inactivate').expect(401);
    await request(app.getHttpServer()).patch('/patients/patient-1/reactivate').expect(401);
    expect(prisma.patient.updateMany).not.toHaveBeenCalled();
  });
});


describe('PatientsController (Tarefa 9 R2 - GET /patients?status=inactive)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaMock;
  let jwtService: JwtService;

  const createdAt = new Date('2026-01-01T00:00:00.000Z');
  const updatedAt = new Date('2026-01-01T00:00:00.000Z');

  async function authHeader(userId = 'user-1', role: Role = Role.CUSTOMER) {
    const token = await jwtService.signAsync(
      { sub: userId, role },
      { secret: 'test-secret', expiresIn: 3600 },
    );
    return { Authorization: `Bearer ${token}` };
  }

  function patientEntity(overrides: Partial<Record<string, unknown>> = {}) {
    return {
      id: 'patient-1',
      userId: 'user-1',
      name: 'Ana Maria',
      cpf: '52998224725',
      phone: '(11) 99999-9999',
      birthDate: new Date('1990-05-10T00:00:00.000Z'),
      chiefComplaint: null,
      clinicalHistory: null,
      comorbidities: [],
      isActive: false,
      createdAt,
      updatedAt,
      ...overrides,
    };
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

  it('GET /patients?status=inactive returns only inactive patients owned by user (CA9)', async () => {
    prisma.patient.findMany.mockResolvedValue([
      patientEntity({ id: 'p-inactive', userId: 'user-1', name: 'Ana Inativa', isActive: false }),
    ]);

    const response = await request(app.getHttpServer())
      .get('/patients?status=inactive')
      .set(await authHeader('user-1'))
      .expect(200);

    expect(prisma.patient.findMany).toHaveBeenCalledWith({
      where: { userId: 'user-1', isActive: false },
      orderBy: { createdAt: 'desc' },
    });
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({ id: 'p-inactive', isActive: false });
    expect(response.body.data[0]).not.toHaveProperty('cpf');
  });

  it('GET /patients?status=inactive does not return inactive patients from another owner (CA8/CA15)', async () => {
    const all = [
      patientEntity({ id: 'p1', userId: 'user-1', name: 'Minha', isActive: false }),
      patientEntity({ id: 'p2', userId: 'user-2', name: 'Outra', isActive: false }),
    ];
    prisma.patient.findMany.mockImplementation(async ({ where }: { where: { userId: string; isActive: boolean } }) =>
      all.filter((p) => p.userId === where.userId && p.isActive === where.isActive),
    );

    const response = await request(app.getHttpServer())
      .get('/patients?status=inactive')
      .set(await authHeader('user-1'))
      .expect(200);

    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({ id: 'p1', name: 'Minha' });
    expect(response.body.data.map((p: { id: string }) => p.id)).not.toContain('p2');
  });
});
