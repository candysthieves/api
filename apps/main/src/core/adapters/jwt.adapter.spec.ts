import { jest } from '@jest/globals';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtAdapter } from './jwt.adapter.js';

describe('JwtAdapter (user vs admin token isolation)', () => {
  let jwtAdapter: JwtAdapter;

  beforeEach(() => {
    const configValues: Record<string, string> = {
      JWT_SECRET_KEY: 'access-secret-test-key',
      JWT_SECRET_REFRESH_KEY: 'refresh-secret-test-key',
      JWT_EXPIRES_IN: '5m',
      JWT_REFRESH_EXPIRES_IN: '1h',
    };
    const configService = {
      getOrThrow: jest.fn((key: string) => configValues[key]),
    } as unknown as ConfigService;

    jwtAdapter = new JwtAdapter(new JwtService(), configService);
  });

  it('creates and verifies user tokens', async () => {
    const accessToken = await jwtAdapter.createAccessToken(4);
    const refreshToken = await jwtAdapter.createRefreshToken(4, 'session-u');

    const accessPayload = await jwtAdapter.verifyAccessToken(accessToken);
    expect(accessPayload.userId).toBe(4);

    const refreshPayload = await jwtAdapter.verifyRefreshToken(refreshToken);
    expect(refreshPayload.userId).toBe(4);
    expect(refreshPayload.sessionId).toBe('session-u');
  });

  it('creates and verifies admin access and refresh tokens', async () => {
    const accessToken = await jwtAdapter.createSuperAdminAccessToken(7, ['X']);
    const refreshToken = await jwtAdapter.createSuperAdminRefreshToken(
      7,
      'session-1',
      ['X'],
    );

    const accessPayload =
      await jwtAdapter.verifySuperAdminAccessToken(accessToken);
    expect(accessPayload.adminId).toBe(7);
    expect(accessPayload.permissions).toEqual(['X']);

    const refreshPayload =
      await jwtAdapter.verifySuperAdminRefreshToken(refreshToken);
    expect(refreshPayload.adminId).toBe(7);
    expect(refreshPayload.sessionId).toBe('session-1');
    expect(refreshPayload.permissions).toEqual(['X']);
  });
});
