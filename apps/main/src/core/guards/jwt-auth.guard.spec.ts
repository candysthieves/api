import { jest } from '@jest/globals';
import { ExecutionContext } from '@nestjs/common';
import { JwtAdapter } from '../adapters/jwt.adapter.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

describe('JwtAuthGuard', () => {
  const createContext = (request: Record<string, unknown>): ExecutionContext =>
    ({
      switchToHttp: () => ({ getRequest: () => request }),
    }) as unknown as ExecutionContext;

  it('throws unauthorized when Authorization header is missing', async () => {
    const guard = new JwtAuthGuard({} as unknown as JwtAdapter);

    await expect(
      guard.canActivate(createContext({ headers: {} })),
    ).rejects.toThrow();
  });

  it('attaches verified payload to request.user', async () => {
    const verifyAccessToken = jest
      .fn<() => Promise<unknown>>()
      .mockResolvedValueOnce({
        userId: 10,
        permissions: ['X'],
        iat: 1,
        exp: 2,
      });

    const guard = new JwtAuthGuard({
      verifyAccessToken,
    } as unknown as JwtAdapter);

    const req: Record<string, unknown> = {
      headers: { authorization: 'Bearer test-token' },
    };

    await expect(guard.canActivate(createContext(req))).resolves.toBe(true);
    expect(verifyAccessToken).toHaveBeenCalledWith('test-token');
    expect(req.user).toEqual({
      userId: 10,
      permissions: ['X'],
      iat: 1,
      exp: 2,
    });
  });
});
