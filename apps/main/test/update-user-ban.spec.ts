import { Test } from '@nestjs/testing';
import { CqrsModule } from '@nestjs/cqrs';
import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AppConfig } from '../src/app.config.js';
import { setupApp } from '../src/setup/app-setup.js';
import { UsersController } from '../src/modules/user-accounts/api/controllers/users.controller.js';
import { AccessTokenGuard } from '../src/modules/user-accounts/api/guards/access-token.guard.js';
import { OptionalAccessTokenGuard } from '../src/modules/user-accounts/api/guards/optional-access-token.guard.js';
import { UsersRepository } from '../src/modules/user-accounts/infrastructure/repositories/user-repositories/users.repository.js';
import { UpdateUserBanUseCase } from '../src/modules/user-accounts/application/use-cases/users-use-cases/update-user-ban.usecase.js';

jest.mock('../src/infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));
jest.mock('../src/generated/prisma/client.js', () =>
  jest.requireActual<typeof import('../src/generated/prisma/enums.js')>(
    '../src/generated/prisma/enums.js',
  ),
);

jest.mock(
  '../src/modules/user-accounts/infrastructure/repositories/user-repositories/users.repository.js',
  () => ({
    UsersRepository: class UsersRepository {},
  }),
);

describe('PATCH /users/:userId/ban', () => {
  let app: NestExpressApplication;
  let isBanned: boolean;
  const updateBanStatus = jest.fn((userId: number, value: boolean) => {
    if (userId !== 42) return Promise.resolve(false);
    isBanned = value;
    return Promise.resolve(true);
  });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [CqrsModule.forRoot()],
      controllers: [UsersController],
      providers: [
        UpdateUserBanUseCase,
        { provide: UsersRepository, useValue: { updateBanStatus } },
        {
          provide: AppConfig,
          useValue: { adminUsername: 'admin', adminPassword: 'test-password' },
        },
      ],
    })
      .overrideGuard(AccessTokenGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(OptionalAccessTokenGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = module.createNestApplication<NestExpressApplication>();
    setupApp(app);
    await app.init();
  });

  beforeEach(() => {
    isBanned = false;
    updateBanStatus.mockClear();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('sets, repeats and clears the flag', async () => {
    for (const value of [true, true, false, false]) {
      const response = await request(app.getHttpServer())
        .patch('/users/42/ban')
        .auth('admin', 'test-password')
        .send({ isBanned: value })
        .expect(204);
      expect(response.text).toBe('');
      expect(isBanned).toBe(value);
    }
  });

  it.each([{}, { isBanned: null }, { isBanned: 'true' }, { isBanned: 1 }])(
    'rejects invalid body %j',
    async (body) => {
      await request(app.getHttpServer())
        .patch('/users/42/ban')
        .auth('admin', 'test-password')
        .send(body)
        .expect(400);
      expect(updateBanStatus).not.toHaveBeenCalled();
    },
  );

  it.each(['0', '-1', '1.5', 'abc'])('rejects invalid ID %s', async (id) => {
    await request(app.getHttpServer())
      .patch(`/users/${id}/ban`)
      .auth('admin', 'test-password')
      .send({ isBanned: true })
      .expect(400);
    expect(updateBanStatus).not.toHaveBeenCalled();
  });

  it('returns 404 for a missing user', async () => {
    await request(app.getHttpServer())
      .patch('/users/999/ban')
      .auth('admin', 'test-password')
      .send({ isBanned: true })
      .expect(404);
  });

  it.each([undefined, 'Basic d3Jvbmc6d3Jvbmc=', 'Bearer user-token'])(
    'rejects non-admin authorization %s',
    async (authorization) => {
      const call = request(app.getHttpServer()).patch('/users/42/ban');
      if (authorization) call.set('Authorization', authorization);
      await call.send({ isBanned: true }).expect(401);
      expect(updateBanStatus).not.toHaveBeenCalled();
    },
  );
});
