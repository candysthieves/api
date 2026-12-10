jest.mock('../../../../../infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class {},
}));
jest.mock('../../../../../generated/prisma/client.js', () => ({}));

import { jest } from '@jest/globals';
import { ExecutionContext } from '@nestjs/common';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { JwtAdapter } from '../../../../../core/adapters/jwt.adapter.js';
import { AdminGuard } from '../../../api/guards/admin.guard.js';
import { AdminsRepository } from '../../../infrastructure/repositories/admin-repositories/admins.repository.js';
import {
  AdminProfileQuery,
  AdminProfileQueryHandler,
} from './admin-profile.query-handler.js';

describe('GET /admin/auth/me', () => {
  it('AdminGuard verifies admin access token and attaches request.admin', async () => {
    const verifyAccessToken = jest
      .fn<() => Promise<unknown>>()
      .mockResolvedValueOnce({
        userId: 3,
        iat: 1,
        exp: 2,
      });
    const findById = jest
      .fn<() => Promise<unknown>>()
      .mockResolvedValueOnce({ id: 3, email: 'sa@example.com' });

    const guard = new AdminGuard(
      { verifyAccessToken } as unknown as JwtAdapter,
      { findById } as unknown as AdminsRepository,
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
    expect(verifyAccessToken).toHaveBeenCalledWith('admin-token');
    expect(findById).toHaveBeenCalledWith(3);
    expect(adminReq.admin).toEqual({
      userId: 3,
      iat: 1,
      exp: 2,
    });
  });

  it('AdminProfileQueryHandler returns admin profile and rejects missing account', async () => {
    const createdAt = new Date('2026-01-01T00:00:00.000Z');
    const findAdminByIdWithPermissions = jest
      .fn<() => Promise<unknown>>()
      .mockResolvedValueOnce({
        id: 3,
        email: 'sa@example.com',
        createdAt,
        permissions: [
          { permission: { code: 'USERS_READ' } },
          { permission: { code: 'POSTS_DELETE' } },
        ],
      })
      .mockResolvedValueOnce(null);

    const handler = new AdminProfileQueryHandler({
      findByIdWithPermissions: findAdminByIdWithPermissions,
    } as unknown as AdminsRepository);

    const result = await handler.execute(new AdminProfileQuery(3));

    expect(findAdminByIdWithPermissions).toHaveBeenCalledWith(3);
    expect(result).toEqual({
      id: '3',
      email: 'sa@example.com',
      createdAt,
      permissions: ['USERS_READ', 'POSTS_DELETE'],
    });

    await expect(
      handler.execute(new AdminProfileQuery(999)),
    ).rejects.toMatchObject({
      errorCode: ErrorStatus.ADMIN_INVALID_CREDENTIALS,
    });
  });
});
