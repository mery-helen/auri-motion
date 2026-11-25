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
import { JwtStrategy } from '../auth/strategies/jwt.strategy.js';
import { AdminController } from './admin.controller.js';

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

describe('AdminController (CA14)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
      controllers: [AdminController],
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
    }).compile();

    jwtService = moduleRef.get(JwtService);

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /admin/ping returns 401 without token', async () => {
    const response = await request(app.getHttpServer()).get('/admin/ping').expect(401);

    expect(response.body.erro).toBe('Unauthorized');
  });

  it('GET /admin/ping returns 403 for CUSTOMER token', async () => {
    const token = await jwtService.signAsync(
      { sub: 'user-1', role: Role.CUSTOMER },
      { secret: 'test-secret', expiresIn: 3600 },
    );

    const response = await request(app.getHttpServer())
      .get('/admin/ping')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);

    expect(response.body.erro).toBe('Forbidden');
  });

  it('GET /admin/ping returns 200 for ADMIN token', async () => {
    const token = await jwtService.signAsync(
      { sub: 'admin-1', role: Role.ADMIN },
      { secret: 'test-secret', expiresIn: 3600 },
    );

    const response = await request(app.getHttpServer())
      .get('/admin/ping')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(response.body.data).toEqual({ ok: true });
  });
});
