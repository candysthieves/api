jest.mock('../../../../../infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class {},
}));
jest.mock('../../../../../generated/prisma/client.js', () => ({}));

import { jest } from '@jest/globals';
import { ExecutionContext } from '@nestjs/common';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { AdminLoginDto } from '../../../api/dto/auth/admin-login.dto.js';
import { HashAdapter } from '../../../../../core/adapters/hash.adapter.js';
import { JwtAdapter } from '../../../../../core/adapters/jwt.adapter.js';
import { AdminsRepository } from '../../../infrastructure/repositories/admin-repositories/admins.repository.js';
import { AdminSessionsRepository } from '../../../infrastructure/repositories/admin-repositories/admin-sessions.repository.js';
import { AdminAuthSessionService } from '../../services/admin-auth-session.service.js';
import { AdminLoginCommand, AdminLoginUseCase } from './admin-login.usecase.js';
import {
  AdminRefreshTokenCommand,
  AdminRefreshTokenUseCase,
} from './admin-refresh-token.usecase.js';
import {
  AdminLogoutCommand,
  AdminLogoutUseCase,
} from './admin-logout.usecase.js';
import { AdminGuard } from '../../../api/guards/admin.guard.js';
import { AdminRefreshTokenGuard } from '../../../api/guards/admin-refresh-token.guard.js';
import type { JwtAdminRefreshPayload } from '../../../../../core/types/jwt-payload.type.js';

describe('Admin authentication flow', () => {
  const createHttpContext = (request: Record<string, unknown>) =>
    ({
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    }) as unknown as ExecutionContext;

  it('rejects login when admin email is not found or password is wrong', async () => {
    const hashAdapter = {
      compare: jest.fn<() => Promise<boolean>>().mockResolvedValue(false),
    } as unknown as HashAdapter;
    const findByEmailWithPermissions = jest
      .fn<
        () => Promise<{
          id: number;
          email: string;
          password: string;
          permissions: { permission: { code: string } }[];
        } | null>
      >()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 1,
        email: 'sa@example.com',
        password: 'hashed-password',
        permissions: [{ permission: { code: 'X' } }],
      });
    const AdminsRepository = {
      findByEmailWithPermissions,
    } as unknown as AdminsRepository;
    const createSessionAndTokens = jest.fn();
    const sessionService = {
      createSessionAndTokens,
    } as unknown as AdminAuthSessionService;

    const useCase = new AdminLoginUseCase(
      hashAdapter,
      AdminsRepository,
      sessionService,
    );

    await expect(
      useCase.execute(
        new AdminLoginCommand(
          { email: 'sa@example.com', password: 'password123' },
          '127.0.0.1',
          'jest',
        ),
      ),
    ).rejects.toMatchObject({
      errorCode: ErrorStatus.ADMIN_INVALID_CREDENTIALS,
    });

    await expect(
      useCase.execute(
        new AdminLoginCommand(
          { email: 'sa@example.com', password: 'wrong' },
          '127.0.0.1',
          'jest',
        ),
      ),
    ).rejects.toMatchObject({
      errorCode: ErrorStatus.ADMIN_INVALID_CREDENTIALS,
    });
    expect(createSessionAndTokens).not.toHaveBeenCalled();
  });

  it('creates session and returns tokens on valid admin login', async () => {
    const hashAdapter = {
      compare: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
    } as unknown as HashAdapter;
    const AdminsRepository = {
      findByEmailWithPermissions: jest
        .fn<
          () => Promise<{
            id: number;
            email: string;
            password: string;
            permissions: { permission: { code: string } }[];
          }>
        >()
        .mockResolvedValue({
          id: 5,
          email: 'sa@example.com',
          password: 'hashed-password',
          permissions: [{ permission: { code: 'X' } }],
        }),
    } as unknown as AdminsRepository;
    const createSessionAndTokens = jest
      .fn<() => Promise<{ accessToken: string; refreshToken: string }>>()
      .mockResolvedValue({ accessToken: 'acc', refreshToken: 'ref' });
    const sessionService = {
      createSessionAndTokens,
    } as unknown as AdminAuthSessionService;

    const useCase = new AdminLoginUseCase(
      hashAdapter,
      AdminsRepository,
      sessionService,
    );

    const tokens = await useCase.execute(
      new AdminLoginCommand(
        { email: 'sa@example.com', password: 'password123' },
        '127.0.0.1',
        'Mozilla',
      ),
    );

    expect(tokens).toEqual({ accessToken: 'acc', refreshToken: 'ref' });
    expect(createSessionAndTokens).toHaveBeenCalledWith(
      5,
      '127.0.0.1',
      'Mozilla',
      ['X'],
    );
  });

  it('rotates admin tokens and revokes session on logout', async () => {
    const jwtAdapter = {
      createAdminAccessToken: jest
        .fn<() => Promise<string>>()
        .mockResolvedValue('new-access'),
      createAdminRefreshToken: jest
        .fn<() => Promise<string>>()
        .mockResolvedValue('new-refresh'),
      decodeRefreshToken: jest.fn().mockReturnValue({
        userId: 5,
        sessionId: 'sess-1',
        iat: 1000,
        exp: 2000,
      }),
    } as unknown as JwtAdapter;

    const updateTokenDates = jest
      .fn<() => Promise<boolean>>()
      .mockResolvedValue(true);
    const deleteById = jest
      .fn<() => Promise<void>>()
      .mockResolvedValue(undefined);
    const sessionsRepository = {
      updateTokenDates,
      deleteById,
    } as unknown as AdminSessionsRepository;

    const refreshUseCase = new AdminRefreshTokenUseCase(
      jwtAdapter,
      sessionsRepository,
      {
        findByIdWithPermissions: jest
          .fn<() => Promise<{ permissions: [] }>>()
          .mockResolvedValue({ permissions: [] }),
      } as unknown as AdminsRepository,
    );
    const payload = {
      userId: 5,
      sessionId: 'sess-1',
      iat: 500,
      exp: 1500,
    };

    const rotated = await refreshUseCase.execute(
      new AdminRefreshTokenCommand(payload),
    );
    expect(rotated).toEqual({
      accessToken: 'new-access',
      refreshToken: 'new-refresh',
    });
    expect(updateTokenDates).toHaveBeenCalledWith(
      'sess-1',
      new Date(1000 * 1000),
      new Date(2000 * 1000),
    );

    const logoutUseCase = new AdminLogoutUseCase(sessionsRepository);
    await logoutUseCase.execute(new AdminLogoutCommand(payload));
    expect(deleteById).toHaveBeenCalledWith('sess-1', 5);
  });

  for (const permissions of [['users:read', 'users:delete'], ['X'], []]) {
    it(`uses current database permissions for both rotated tokens: ${JSON.stringify(permissions)}`, async () => {
      const payload: JwtAdminRefreshPayload = {
        userId: 5,
        sessionId: 'sess-permissions',
        iat: 1000,
        exp: 2000,
        permissions: ['X', 'stale:permission'],
      };
      const createAccessToken = jest
        .fn<() => Promise<string>>()
        .mockResolvedValue('new-access');
      const createRefreshToken = jest
        .fn<() => Promise<string>>()
        .mockResolvedValue('new-refresh');
      const jwtAdapter = {
        verifyRefreshToken: jest
          .fn<() => Promise<JwtAdminRefreshPayload>>()
          .mockResolvedValue(payload),
        createAdminAccessToken: createAccessToken,
        createAdminRefreshToken: createRefreshToken,
        decodeRefreshToken: jest
          .fn()
          .mockReturnValue({ ...payload, iat: 1500, exp: 2500 }),
      } as unknown as JwtAdapter;
      const sessionsRepository = {
        findActiveById: jest
          .fn<() => Promise<{ adminUserId: number; expiresAt: Date }>>()
          .mockResolvedValue({
            adminUserId: payload.userId,
            expiresAt: new Date(payload.exp * 1000),
          }),
        updateTokenDates: jest
          .fn<() => Promise<boolean>>()
          .mockResolvedValue(true),
      } as unknown as AdminSessionsRepository;
      const request: {
        cookies: { refreshToken: string };
        admin?: JwtAdminRefreshPayload;
      } = {
        cookies: { refreshToken: 'signed-refresh' },
      };
      const guard = new AdminRefreshTokenGuard(jwtAdapter, sessionsRepository);
      await expect(guard.canActivate(createHttpContext(request))).resolves.toBe(
        true,
      );
      expect(request.admin).toBeDefined();

      const useCase = new AdminRefreshTokenUseCase(
        jwtAdapter,
        sessionsRepository,
        {
          findByIdWithPermissions: jest
            .fn<
              () => Promise<{ permissions: { permission: { code: string } }[] }>
            >()
            .mockResolvedValue({
              permissions: permissions.map((code) => ({
                permission: { code },
              })),
            }),
        } as unknown as AdminsRepository,
      );
      await useCase.execute(new AdminRefreshTokenCommand(request.admin!));

      expect(createAccessToken).toHaveBeenCalledWith(
        payload.userId,
        permissions,
      );
      expect(createRefreshToken).toHaveBeenCalledWith(
        payload.userId,
        payload.sessionId,
        permissions,
      );
    });
  }

  it('rejects refresh for a deleted admin without issuing tokens or extending the session', async () => {
    const createAccessToken = jest.fn();
    const createRefreshToken = jest.fn();
    const updateTokenDates = jest.fn();
    const useCase = new AdminRefreshTokenUseCase(
      {
        createAdminAccessToken: createAccessToken,
        createAdminRefreshToken: createRefreshToken,
      } as unknown as JwtAdapter,
      { updateTokenDates } as unknown as AdminSessionsRepository,
      {
        findByIdWithPermissions: jest
          .fn<() => Promise<null>>()
          .mockResolvedValue(null),
      } as unknown as AdminsRepository,
    );

    await expect(
      useCase.execute(
        new AdminRefreshTokenCommand({
          userId: 5,
          sessionId: 'deleted-admin-session',
          iat: 1000,
          exp: 2000,
          permissions: ['X'],
        }),
      ),
    ).rejects.toMatchObject({
      errorCode: ErrorStatus.ADMIN_INVALID_CREDENTIALS,
    });
    expect(createAccessToken).not.toHaveBeenCalled();
    expect(createRefreshToken).not.toHaveBeenCalled();
    expect(updateTokenDates).not.toHaveBeenCalled();
  });

  it('validates AdminGuard and AdminRefreshTokenGuard invariants', async () => {
    const jwtAdapter = {
      verifyAccessToken: jest
        .fn<
          () => Promise<{
            userId: number;
            iat: number;
            exp: number;
          }>
        >()
        .mockResolvedValue({
          userId: 3,
          iat: 1,
          exp: 2,
        }),
      verifyRefreshToken: jest
        .fn<
          () => Promise<{
            userId: number;
            sessionId: string;
            iat: number;
            exp: number;
          }>
        >()
        .mockResolvedValue({
          userId: 3,
          sessionId: 'sess-3',
          iat: 10,
          exp: 20,
        }),
    } as unknown as JwtAdapter;

    const AdminsRepository = {
      findById: jest
        .fn<() => Promise<{ id: number } | null>>()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 3 }),
    } as unknown as AdminsRepository;

    const accessGuard = new AdminGuard(jwtAdapter, AdminsRepository);
    const accessReq: Record<string, unknown> = {
      headers: { authorization: 'Bearer token-123' },
    };

    await expect(
      accessGuard.canActivate(createHttpContext(accessReq)),
    ).rejects.toMatchObject({
      errorCode: ErrorStatus.ADMIN_INVALID_CREDENTIALS,
    });
    await expect(
      accessGuard.canActivate(createHttpContext(accessReq)),
    ).resolves.toBe(true);
    expect(accessReq.admin).toEqual({
      userId: 3,
      iat: 1,
      exp: 2,
    });

    const sessionsRepository = {
      findActiveById: jest
        .fn<() => Promise<{ adminUserId: number; expiresAt: Date } | null>>()
        .mockResolvedValueOnce({
          adminUserId: 3,
          expiresAt: new Date(999 * 1000),
        })
        .mockResolvedValueOnce({
          adminUserId: 3,
          expiresAt: new Date(20 * 1000),
        }),
    } as unknown as AdminSessionsRepository;

    const refreshGuard = new AdminRefreshTokenGuard(
      jwtAdapter,
      sessionsRepository,
    );
    const refreshReq: Record<string, unknown> = {
      cookies: { refreshToken: 'ref-123' },
    };

    await expect(
      refreshGuard.canActivate(createHttpContext(refreshReq)),
    ).rejects.toThrow();
    await expect(
      refreshGuard.canActivate(createHttpContext(refreshReq)),
    ).resolves.toBe(true);
  });

  it('validates AdminLoginDto with default admin credentials', () => {
    const validDto = plainToInstance(AdminLoginDto, {
      email: 'admin@gmail.com',
      password: 'admin',
    });
    expect(validateSync(validDto)).toHaveLength(0);

    const shortPasswordDto = plainToInstance(AdminLoginDto, {
      email: 'admin@gmail.com',
      password: '1234',
    });
    expect(validateSync(shortPasswordDto).length).toBeGreaterThan(0);
  });
});
