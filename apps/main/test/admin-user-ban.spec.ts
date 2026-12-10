import { ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtService } from '@nestjs/jwt';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAdapter } from '../src/core/adapters/jwt.adapter.js';
import { ErrorStatus } from '../src/core/exceptions/domain-exception-code.js';
import { DomainExceptions } from '../src/core/exceptions/domain-exceptions.js';
import { AdminUsersController } from '../src/modules/admin/api/controllers/admin-users.controller.js';
import { AdminsRepository } from '../src/modules/admin/infrastructure/repositories/admin-repositories/admins.repository.js';
import { BanUserUseCase } from '../src/modules/user-accounts/application/use-cases/users-use-cases/ban-user.usecase.js';
import { UnbanUserUseCase } from '../src/modules/user-accounts/application/use-cases/users-use-cases/unban-user.usecase.js';
import { UsersRepository } from '../src/modules/user-accounts/infrastructure/repositories/user-repositories/users.repository.js';
import { setupApp } from '../src/setup/app-setup.js';

jest.mock('@nestjs/graphql', () => ({
  GqlExecutionContext: { create: jest.fn() },
}));
jest.mock('../src/infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class PrismaService {},
}));
jest.mock(
  '../src/modules/user-accounts/infrastructure/repositories/user-repositories/users.repository.js',
  () => ({ UsersRepository: class UsersRepository {} }),
);

describe('Admin REST user bans', () => {
  let app: NestExpressApplication;
  let jwt: JwtAdapter;
  let banReasonId: number | null;
  const findByIdOrNotFound = (id: number) => {
    if (id !== 42) {
      DomainExceptions.notFound(
        ErrorStatus.USER_NOT_FOUND,
        'userId',
        'User not found',
      );
    }
    return { id };
  };
  const banReasonExists = jest.fn(async (id: number) => id === 1 || id === 2);
  const banUser = jest.fn(async (_userId: number, reasonId: number) => {
    banReasonId = reasonId;
  });
  const unbanUser = jest.fn((_userId: number) => {
    banReasonId = null;
  });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [CqrsModule.forRoot()],
      controllers: [AdminUsersController],
      providers: [
        BanUserUseCase,
        UnbanUserUseCase,
        JwtAdapter,
        JwtService,
        {
          provide: ConfigService,
          useValue: new ConfigService({
            JWT_SECRET_KEY: 'admin-ban-test-access',
            JWT_SECRET_REFRESH_KEY: 'admin-ban-test-refresh',
            JWT_EXPIRES_IN: '1h',
            JWT_REFRESH_EXPIRES_IN: '1d',
          }),
        },
        {
          provide: AdminsRepository,
          useValue: {
            findById: async (id: number) => (id === 101 ? { id } : null),
          },
        },
        {
          provide: UsersRepository,
          useValue: { findByIdOrNotFound, banReasonExists, banUser, unbanUser },
        },
      ],
    }).compile();

    jwt = module.get(JwtAdapter);
    app = module.createNestApplication<NestExpressApplication>();
    setupApp(app);
    await app.init();
  });

  beforeEach(() => {
    banReasonId = null;
    banReasonExists.mockClear();
    banUser.mockClear();
    unbanUser.mockClear();
  });

  afterAll(async () => {
    await app?.close();
  });

  async function adminToken(permissions = ['users:block']) {
    return jwt.createAdminAccessToken(101, permissions);
  }

  it.each(['users:block', 'X'])(
    'bans, changes the reason and unbans with %s',
    async (permission) => {
      const token = await adminToken([permission]);
      for (const reasonId of [1, 1, 2]) {
        await request(app.getHttpServer())
          .patch('/admin/users/42/ban')
          .auth(token, { type: 'bearer' })
          .send({ reasonId })
          .expect(204, '');
        expect(banReasonId).toBe(reasonId);
      }

      for (let attempt = 0; attempt < 2; attempt++) {
        await request(app.getHttpServer())
          .patch('/admin/users/42/unban')
          .auth(token, { type: 'bearer' })
          .expect(204, '');
        expect(banReasonId).toBeNull();
      }
    },
  );

  it.each([
    {},
    { reasonId: null },
    { reasonId: '1' },
    { reasonId: 0 },
    { reasonId: 1.5 },
    { reasonId: 2147483648 },
    { reasonId: 99 },
  ])('rejects invalid or unknown reasons %j', async (body) => {
    await request(app.getHttpServer())
      .patch('/admin/users/42/ban')
      .auth(await adminToken(), { type: 'bearer' })
      .send(body)
      .expect(400);
    expect(banUser).not.toHaveBeenCalled();
  });

  describe.each(['ban', 'unban'])('%s', (action) => {
    const updateUser = action === 'ban' ? banUser : unbanUser;
    function call(userId: string | number) {
      const req = request(app.getHttpServer()).patch(
        `/admin/users/${userId}/${action}`,
      );
      return action === 'ban' ? req.send({ reasonId: 1 }) : req;
    }

    it.each(['0', '-1', '1.5', 'abc', '2147483648'])(
      'rejects invalid user ID %s',
      async (id) => {
        await call(id)
          .auth(await adminToken(), { type: 'bearer' })
          .expect(400);
        expect(updateUser).not.toHaveBeenCalled();
      },
    );

    it('returns 404 for a missing user', async () => {
      await call(999)
        .auth(await adminToken(), { type: 'bearer' })
        .expect(404);
      expect(banReasonExists).not.toHaveBeenCalled();
      expect(updateUser).not.toHaveBeenCalled();
    });

    it('requires an administrator token', async () => {
      await call(42).expect(401);
      await call(42)
        .auth(await jwt.createAccessToken(42), { type: 'bearer' })
        .expect(401);
      expect(updateUser).not.toHaveBeenCalled();
    });

    it.each(['users:read', 'users:unblock'])(
      'denies administrators with only %s',
      async (permission) => {
        await call(42)
          .auth(await adminToken([permission]), { type: 'bearer' })
          .expect(403);
        expect(updateUser).not.toHaveBeenCalled();
      },
    );
  });
});
