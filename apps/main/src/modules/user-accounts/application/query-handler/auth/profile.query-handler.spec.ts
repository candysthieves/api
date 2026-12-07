jest.mock('../../../../../infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class {},
}));
jest.mock('../../../../../generated/prisma/client.js', () => ({}));

import { jest } from '@jest/globals';
import { ExecutionContext } from '@nestjs/common';
import { JwtAdapter } from '../../../../../core/adapters/jwt.adapter.js';
import { AccessTokenGuard } from '../../../api/guards/access-token.guard.js';
import { UsersQueryRepository } from '../../../infrastructure/repositories/user-repositories/users.query.repository.js';
import { ProfileQuery, ProfileQueryHandler } from './profile.query-handler.js';

describe('GET /auth/me (user only)', () => {
  it('AccessTokenGuard attaches verified user payload to request.user', async () => {
    const verifyAccessToken = jest
      .fn<() => Promise<unknown>>()
      .mockResolvedValueOnce({ role: 'user', userId: 10, iat: 1, exp: 2 });

    const guard = new AccessTokenGuard({
      verifyAccessToken,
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
    expect(verifyAccessToken).toHaveBeenCalledWith('user-token');
    expect(userReq.user).toEqual({
      role: 'user',
      userId: 10,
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

    const handler = new ProfileQueryHandler({
      findByIdOrNotFound,
    } as unknown as UsersQueryRepository);

    const result = await handler.execute(new ProfileQuery(10));

    expect(findByIdOrNotFound).toHaveBeenCalledWith(10);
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
});
