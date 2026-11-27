import { INestApplication, ValidationPipe } from '@nestjs/common';
import { SwaggerModule } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { Role } from '../generated/prisma/client.js';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter.js';
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../src/common/guards/roles.guard.js';
import { TransformInterceptor } from '../src/common/interceptors/transform.interceptor.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from '../src/modules/auth/auth.module.js';
import { PatientsModule } from '../src/modules/patients/patients.module.js';
import { AdminController } from '../src/modules/admin/admin.controller.js';
import { AppController } from '../src/app.controller.js';
import { AppService } from '../src/app.service.js';
import { PassportModule } from '@nestjs/passport';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import * as bcrypt from 'bcrypt';
import { buildSwaggerConfig } from '../src/swagger.config.js';
import { AppModule } from '../src/app.module.js';

type PrismaMock = {
  user: { findUnique: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn> };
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
    user: { findUnique: vi.fn(), create: vi.fn() },
    patient: { create: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
  };
}

function createConfigServiceMock() {
  const values: Record<string, string> = { JWT_SECRET: 'test-secret', JWT_EXPIRES_IN: '3600' };
  return { get: vi.fn((key: string) => values[key]), getOrThrow: vi.fn((key: string) => values[key]) };
}

describe('Tarefa 10 - Swagger Bearer + suíte negativa consolidada', () => {
  describe('CA16 - Swagger Bearer (config real)', () => {
    let app: INestApplication<App>;

    beforeEach(async () => {
      const moduleRef = await Test.createTestingModule({
        imports: [AuthModule, PatientsModule, PassportModule.register({ defaultStrategy: 'jwt' })],
        controllers: [AppController, AdminController],
        providers: [
          AppService,
          { provide: APP_GUARD, useClass: JwtAuthGuard },
          { provide: APP_GUARD, useClass: RolesGuard },
          { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
          { provide: APP_FILTER, useClass: AllExceptionsFilter },
          { provide: APP_PIPE, useValue: new ValidationPipe({ transform: true, whitelist: true, forbidNonWhitelisted: true }) },
        ],
      })
        .overrideProvider(PrismaService).useValue(createPrismaMock())
        .overrideProvider(ConfigService).useValue(createConfigServiceMock())
        .compile();
      app = moduleRef.createNestApplication();
      // usa a MESMA config do main.ts (fonte única)
      const config = buildSwaggerConfig();
      SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, config));
      await app.init();
    });

    afterEach(async () => { await app.close(); });

    it('documento OpenAPI expõe Bearer e endpoints protegidos o declaram; rotas públicas não', async () => {
      const response = await request(app.getHttpServer()).get('/docs-json').expect(200);
      const document = response.body;
      expect(document.components?.securitySchemes).toMatchObject({ bearer: { type: 'http', scheme: 'bearer' } });
      expect(document.paths['/patients']?.get?.security).toEqual(expect.arrayContaining([expect.objectContaining({ bearer: [] })]));
      expect(document.paths['/admin/ping']?.get?.security).toEqual(expect.arrayContaining([expect.objectContaining({ bearer: [] })]));
      expect(document.paths['/']?.get?.security).toEqual(expect.arrayContaining([expect.objectContaining({ bearer: [] })]));
      const loginSecurity = document.paths['/auth/login']?.post?.security ?? [];
      expect(loginSecurity).not.toEqual(expect.arrayContaining([expect.objectContaining({ bearer: [] })]));
    });
  });

  describe('CA17/CA18 - negativos contra AppModule real', () => {
    let app: INestApplication<App>;
    let prisma: PrismaMock;
    let jwtService: JwtService;

    beforeEach(async () => {
      prisma = createPrismaMock();
      const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
        .overrideProvider(PrismaService).useValue(prisma)
        .overrideProvider(ConfigService).useValue(createConfigServiceMock())
        .compile();
      app = moduleRef.createNestApplication();
      await app.init();
      jwtService = moduleRef.get(JwtService);
    });

    afterEach(async () => { await app.close(); });

    async function bearerFor(userId: string, role: Role, expiresIn = 3600) {
      const token = await jwtService.signAsync({ sub: userId, role }, { secret: 'test-secret', expiresIn });
      return { Authorization: `Bearer ${token}` };
    }

    it('CA17: sem token em rota protegida = 401 (guard global do AppModule)', async () => {
      const response = await request(app.getHttpServer()).get('/patients').expect(401);
      expect(response.body.erro).toBe('Unauthorized');
    });

    it('CA17: token de papel errado = 403 (RolesGuard do AppModule)', async () => {
      const response = await request(app.getHttpServer())
        .get('/admin/ping')
        .set(await bearerFor('user-1', Role.CUSTOMER))
        .expect(403);
      expect(response.body.erro).toBe('Forbidden');
    });

    it('CA17: paciente de outro fisioterapeuta = 404 sem vazar dados (CA8)', async () => {
      prisma.patient.findFirst.mockResolvedValue(null);
      const response = await request(app.getHttpServer())
        .get('/patients/patient-of-other')
        .set(await bearerFor('user-1', Role.CUSTOMER))
        .expect(404);
      expect(response.body.erro).toBeDefined();
      expect(response.body.data).toBeUndefined();
      expect(JSON.stringify(response.body)).not.toContain('52998224725');
    });

    it('CA18: e-mail inexistente e senha errada retornam a mesma mensagem genérica', async () => {
      const validPayload = { email: 'ana@example.com', password: 'Senha@123' };
      prisma.user.findUnique.mockResolvedValueOnce(null);
      const unknownEmail = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'missing@example.com', password: validPayload.password })
        .expect(401);

      const passwordHash = await bcrypt.hash(validPayload.password, 10);
      prisma.user.findUnique.mockResolvedValueOnce({
        id: 'user-1', name: 'Ana', email: validPayload.email, passwordHash, role: Role.CUSTOMER, createdAt: new Date(),
      });
      const wrongPassword = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: validPayload.email, password: 'Wrong@123' })
        .expect(401);

      expect(unknownEmail.body.erro).toBe('Credenciais inválidas');
      expect(wrongPassword.body.erro).toBe('Credenciais inválidas');
      expect(unknownEmail.body.erro).toBe(wrongPassword.body.erro);
    });

    it('CA18: token expirado = 401', async () => {
      const token = await jwtService.signAsync({ sub: 'user-1', role: Role.CUSTOMER }, { secret: 'test-secret', expiresIn: -10 });
      const response = await request(app.getHttpServer()).get('/patients').set('Authorization', `Bearer ${token}`).expect(401);
      expect(response.body.erro).toBe('Unauthorized');
    });

    it('CA18: token ausente = 401', async () => {
      const response = await request(app.getHttpServer()).get('/patients').expect(401);
      expect(response.body.erro).toBe('Unauthorized');
    });

    it('CA18: token adulterado (assinatura inválida) = 401', async () => {
      const token = await jwtService.signAsync({ sub: 'user-1', role: Role.CUSTOMER }, { secret: 'wrong-secret', expiresIn: 3600 });
      const response = await request(app.getHttpServer()).get('/patients').set('Authorization', `Bearer ${token}`).expect(401);
      expect(response.body.erro).toBe('Unauthorized');
    });
  });
});
