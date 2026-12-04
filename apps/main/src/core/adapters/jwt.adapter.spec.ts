import { jest } from '@jest/globals';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { JwtAdapter } from './jwt.adapter.js';

describe('JwtAdapter (user vs super-admin token isolation)', () => {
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

  it('creates and verifies user tokens with role "user"', async () => {
    const accessToken = await jwtAdapter.createAccessToken(4);
    const refreshToken = await jwtAdapter.createRefreshToken(4, 'session-u');

    const accessPayload = await jwtAdapter.verifyAccessToken(accessToken);
    expect(accessPayload.userId).toBe(4);
    expect(accessPayload.role).toBe('user');

    const refreshPayload = await jwtAdapter.verifyRefreshToken(refreshToken);
    expect(refreshPayload.userId).toBe(4);
    expect(refreshPayload.sessionId).toBe('session-u');
    expect(refreshPayload.role).toBe('user');
  });

  it('creates and verifies super-admin access and refresh tokens', async () => {
    const accessToken = await jwtAdapter.createSuperAdminAccessToken(7);
    const refreshToken = await jwtAdapter.createSuperAdminRefreshToken(
      7,
      'session-1',
    );

    const accessPayload =
      await jwtAdapter.verifySuperAdminAccessToken(accessToken);
    expect(accessPayload.superAdminId).toBe(7);
    expect(accessPayload.role).toBe('super-admin');

    const refreshPayload =
      await jwtAdapter.verifySuperAdminRefreshToken(refreshToken);
    expect(refreshPayload.superAdminId).toBe(7);
    expect(refreshPayload.sessionId).toBe('session-1');
    expect(refreshPayload.role).toBe('super-admin');
  });

  it('verifies both user and super-admin access tokens in verifyMeAccessToken', async () => {
    const userAccessToken = await jwtAdapter.createAccessToken(11);
    const saAccessToken = await jwtAdapter.createSuperAdminAccessToken(22);

    const meUser = await jwtAdapter.verifyMeAccessToken(userAccessToken);
    expect(meUser).toMatchObject({ role: 'user', userId: 11 });

    const meAdmin = await jwtAdapter.verifyMeAccessToken(saAccessToken);
    expect(meAdmin).toMatchObject({ role: 'super-admin', superAdminId: 22 });
  });

  it('rejects regular user tokens in super-admin verifiers', async () => {
    const userAccessToken = await jwtAdapter.createAccessToken(1);
    const userRefreshToken = await jwtAdapter.createRefreshToken(
      1,
      'session-user',
    );

    await expect(
      jwtAdapter.verifySuperAdminAccessToken(userAccessToken),
    ).rejects.toThrow();
    await expect(
      jwtAdapter.verifySuperAdminRefreshToken(userRefreshToken),
    ).rejects.toThrow();
  });

  it('rejects super-admin tokens in regular user verifiers', async () => {
    const saAccessToken = await jwtAdapter.createSuperAdminAccessToken(1);
    const saRefreshToken = await jwtAdapter.createSuperAdminRefreshToken(
      1,
      'session-sa',
    );

    await expect(jwtAdapter.verifyAccessToken(saAccessToken)).rejects.toThrow();
    await expect(
      jwtAdapter.verifyRefreshToken(saRefreshToken),
    ).rejects.toThrow();
  });
});
