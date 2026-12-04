jest.mock('../../../../../infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class {},
}));
jest.mock('../../../../../generated/prisma/client.js', () => ({}));

import { jest } from '@jest/globals';
import { ExecutionContext } from '@nestjs/common';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { JwtAdapter } from '../../../../../core/adapters/jwt.adapter.js';
import { MeAccessTokenGuard } from '../../../api/guards/me-access-token.guard.js';
import { UsersQueryRepository } from '../../../infrastructure/repositories/user-repositories/users.query.repository.js';
import { SuperAdminsRepository } from '../../../infrastructure/repositories/super-admin-repositories/super-admins.repository.js';
import { ProfileQuery, ProfileQueryHandler } from './profile.query-handler.js';

describe('Unified GET /auth/me (user & super-admin)', () => {
  it('MeAccessTokenGuard attaches verified user or super-admin payload to request.meAuth', async () => {
    const verifyMeAccessToken = jest
      .fn<() => Promise<unknown>>()
      .mockResolvedValueOnce({ role: 'user', userId: 10, iat: 1, exp: 2 })
      .mockResolvedValueOnce({
        role: 'super-admin',
        userId: 3,
        iat: 1,
        exp: 2,
      });

    const guard = new MeAccessTokenGuard({
      verifyMeAccessToken,
    } as unknown as JwtAdapter);

    const makeContext = (request: Record<string, unknown>) =>
      ({
        switchToHttp: () => ({ getRequest: () => request }),
      }) as unknown as ExecutionContext;

    await expect(
      guard.canActivate(makeContext({ headers: {} })),
    ).rejects.toThrow();

    const userReq: Record<string, unknown> = {
      headers: { authorization: 'Bearer user-token' },
    };
    await expect(guard.canActivate(makeContext(userReq))).resolves.toBe(true);
    expect(userReq.meAuth).toEqual({
      role: 'user',
      userId: 10,
      iat: 1,
      exp: 2,
    });

    const adminReq: Record<string, unknown> = {
      headers: { authorization: 'Bearer admin-token' },
    };
    await expect(guard.canActivate(makeContext(adminReq))).resolves.toBe(true);
    expect(adminReq.meAuth).toEqual({
      role: 'super-admin',
      userId: 3,
      iat: 1,
      exp: 2,
    });
  });

  it('ProfileQueryHandler returns user profile with role "user"', async () => {
    const findByIdOrNotFound = jest
      .fn<() => Promise<unknown>>()
      .mockResolvedValue({
        id: 10,
        email: 'user@example.com',
        username: 'regular_user',
        firstName: 'John',
        lastName: 'Doe',
        isEmailConfirmed: true,
        paymentStatus: 'Personal',
      });
    const findSuperAdminById = jest.fn();

    const handler = new ProfileQueryHandler(
      { findByIdOrNotFound } as unknown as UsersQueryRepository,
      { findById: findSuperAdminById } as unknown as SuperAdminsRepository,
    );

    const result = await handler.execute(
      new ProfileQuery({ role: 'user', userId: 10, iat: 1, exp: 2 }),
    );

    expect(findByIdOrNotFound).toHaveBeenCalledWith(10);
    expect(findSuperAdminById).not.toHaveBeenCalled();
    expect(result).toEqual({
      id: '10',
      email: 'user@example.com',
      username: 'regular_user',
      firstName: 'John',
      lastName: 'Doe',
      isEmailConfirmed: true,
      subscription_type: 'Personal',
      role: 'user',
    });
  });

  it('ProfileQueryHandler returns super-admin profile with role "super-admin" and rejects missing account', async () => {
    const createdAt = new Date('2026-01-01T00:00:00.000Z');
    const findByIdOrNotFound = jest.fn();
    const findSuperAdminById = jest
      .fn<() => Promise<unknown>>()
      .mockResolvedValueOnce({
        id: 3,
        email: 'sa@example.com',
        createdAt,
      })
      .mockResolvedValueOnce(null);

    const handler = new ProfileQueryHandler(
      { findByIdOrNotFound } as unknown as UsersQueryRepository,
      { findById: findSuperAdminById } as unknown as SuperAdminsRepository,
    );

    const result = await handler.execute(
      new ProfileQuery({
        role: 'super-admin',
        userId: 3,
        iat: 1,
        exp: 2,
      }),
    );

    expect(findSuperAdminById).toHaveBeenCalledWith(3);
    expect(findByIdOrNotFound).not.toHaveBeenCalled();
    expect(result).toEqual({
      id: '3',
      email: 'sa@example.com',
      createdAt,
      role: 'super-admin',
    });

    await expect(
      handler.execute(
        new ProfileQuery({
          role: 'super-admin',
          userId: 999,
          iat: 1,
          exp: 2,
        }),
      ),
    ).rejects.toMatchObject({
      errorCode: ErrorStatus.SUPER_ADMIN_INVALID_CREDENTIALS,
    });
  });
});
