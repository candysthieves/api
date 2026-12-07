jest.mock('../../../../../infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class {},
}));
jest.mock('../../../../../generated/prisma/client.js', () => ({}));

import { jest } from '@jest/globals';
import { ExecutionContext } from '@nestjs/common';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { JwtAdapter } from '../../../../../core/adapters/jwt.adapter.js';
import { SuperAdminGuard } from '../../../api/guards/super-admin.guard.js';
import { SuperAdminsRepository } from '../../../infrastructure/repositories/super-admin-repositories/super-admins.repository.js';
import {
  SuperAdminProfileQuery,
  SuperAdminProfileQueryHandler,
} from './super-admin-profile.query-handler.js';

describe('GET /super-admin/auth/me', () => {
  it('SuperAdminGuard verifies super-admin access token and attaches request.superAdmin', async () => {
    const verifySuperAdminAccessToken = jest
      .fn<() => Promise<unknown>>()
      .mockResolvedValueOnce({
        role: 'super-admin',
        userId: 3,
        iat: 1,
        exp: 2,
      });
    const findById = jest
      .fn<() => Promise<unknown>>()
      .mockResolvedValueOnce({ id: 3, email: 'sa@example.com' });

    const guard = new SuperAdminGuard(
      { verifySuperAdminAccessToken } as unknown as JwtAdapter,
      { findById } as unknown as SuperAdminsRepository,
    );

    const makeContext = (request: Record<string, unknown>) =>
      ({
        switchToHttp: () => ({ getRequest: () => request }),
      }) as unknown as ExecutionContext;

    await expect(
      guard.canActivate(makeContext({ headers: {} })),
    ).rejects.toThrow();

    const adminReq: Record<string, unknown> = {
      headers: { authorization: 'Bearer admin-token' },
    };
    await expect(guard.canActivate(makeContext(adminReq))).resolves.toBe(true);
    expect(verifySuperAdminAccessToken).toHaveBeenCalledWith('admin-token');
    expect(findById).toHaveBeenCalledWith(3);
    expect(adminReq.superAdmin).toEqual({
      role: 'super-admin',
      userId: 3,
      iat: 1,
      exp: 2,
    });
  });

  it('SuperAdminProfileQueryHandler returns super-admin profile and rejects missing account', async () => {
    const createdAt = new Date('2026-01-01T00:00:00.000Z');
    const findSuperAdminById = jest
      .fn<() => Promise<unknown>>()
      .mockResolvedValueOnce({
        id: 3,
        email: 'sa@example.com',
        createdAt,
      })
      .mockResolvedValueOnce(null);

    const handler = new SuperAdminProfileQueryHandler({
      findById: findSuperAdminById,
    } as unknown as SuperAdminsRepository);

    const result = await handler.execute(new SuperAdminProfileQuery(3));

    expect(findSuperAdminById).toHaveBeenCalledWith(3);
    expect(result).toEqual({
      id: '3',
      email: 'sa@example.com',
      createdAt,
      role: 'super-admin',
    });

    await expect(
      handler.execute(new SuperAdminProfileQuery(999)),
    ).rejects.toMatchObject({
      errorCode: ErrorStatus.SUPER_ADMIN_INVALID_CREDENTIALS,
    });
  });
});
