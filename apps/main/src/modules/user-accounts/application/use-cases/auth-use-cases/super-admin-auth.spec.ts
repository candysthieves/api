jest.mock('../../../../../infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class {},
}));
jest.mock('../../../../../generated/prisma/client.js', () => ({}));

import { jest } from '@jest/globals';
import { ExecutionContext } from '@nestjs/common';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { SuperAdminLoginDto } from '../../../api/dto/auth/super-admin-login.dto.js';
import { HashAdapter } from '../../../../../core/adapters/hash.adapter.js';
import { JwtAdapter } from '../../../../../core/adapters/jwt.adapter.js';
import { SuperAdminsRepository } from '../../../infrastructure/repositories/super-admin-repositories/super-admins.repository.js';
import { SuperAdminSessionsRepository } from '../../../infrastructure/repositories/super-admin-repositories/super-admin-sessions.repository.js';
import { SuperAdminAuthSessionService } from '../../services/super-admin-auth-session.service.js';
import {
  SuperAdminLoginCommand,
  SuperAdminLoginUseCase,
} from './super-admin-login.usecase.js';
import {
  SuperAdminRefreshTokenCommand,
  SuperAdminRefreshTokenUseCase,
} from './super-admin-refresh-token.usecase.js';
import {
  SuperAdminLogoutCommand,
  SuperAdminLogoutUseCase,
} from './super-admin-logout.usecase.js';
import { SuperAdminGuard } from '../../../api/guards/super-admin.guard.js';
import { SuperAdminRefreshTokenGuard } from '../../../api/guards/super-admin-refresh-token.guard.js';

describe('SuperAdmin authentication flow', () => {
  const createHttpContext = (request: Record<string, unknown>) =>
    ({
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    }) as unknown as ExecutionContext;

  it('rejects login when super-admin email is not found or password is wrong', async () => {
    const hashAdapter = {
      compare: jest.fn<() => Promise<boolean>>().mockResolvedValue(false),
    } as unknown as HashAdapter;
    const findByEmail = jest
      .fn<
        () => Promise<{ id: number; email: string; password: string } | null>
      >()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 1,
        email: 'sa@example.com',
        password: 'hashed-password',
      });
    const superAdminsRepository = {
      findByEmail,
    } as unknown as SuperAdminsRepository;
    const createSessionAndTokens = jest.fn();
    const sessionService = {
      createSessionAndTokens,
    } as unknown as SuperAdminAuthSessionService;

    const useCase = new SuperAdminLoginUseCase(
      hashAdapter,
      superAdminsRepository,
      sessionService,
    );

    await expect(
      useCase.execute(
        new SuperAdminLoginCommand(
          { email: 'sa@example.com', password: 'password123' },
          '127.0.0.1',
          'jest',
        ),
      ),
    ).rejects.toMatchObject({
      errorCode: ErrorStatus.SUPER_ADMIN_INVALID_CREDENTIALS,
    });

    await expect(
      useCase.execute(
        new SuperAdminLoginCommand(
          { email: 'sa@example.com', password: 'wrong' },
          '127.0.0.1',
          'jest',
        ),
      ),
    ).rejects.toMatchObject({
      errorCode: ErrorStatus.SUPER_ADMIN_INVALID_CREDENTIALS,
    });
    expect(createSessionAndTokens).not.toHaveBeenCalled();
  });

  it('creates session and returns tokens on valid super-admin login', async () => {
    const hashAdapter = {
      compare: jest.fn<() => Promise<boolean>>().mockResolvedValue(true),
    } as unknown as HashAdapter;
    const superAdminsRepository = {
      findByEmail: jest
        .fn<() => Promise<{ id: number; email: string; password: string }>>()
        .mockResolvedValue({
          id: 5,
          email: 'sa@example.com',
          password: 'hashed-password',
        }),
    } as unknown as SuperAdminsRepository;
    const createSessionAndTokens = jest
      .fn<() => Promise<{ accessToken: string; refreshToken: string }>>()
      .mockResolvedValue({ accessToken: 'acc', refreshToken: 'ref' });
    const sessionService = {
      createSessionAndTokens,
    } as unknown as SuperAdminAuthSessionService;

    const useCase = new SuperAdminLoginUseCase(
      hashAdapter,
      superAdminsRepository,
      sessionService,
    );

    const tokens = await useCase.execute(
      new SuperAdminLoginCommand(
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
    );
  });

  it('rotates super-admin tokens and revokes session on logout', async () => {
    const jwtAdapter = {
      createSuperAdminAccessToken: jest
        .fn<() => Promise<string>>()
        .mockResolvedValue('new-access'),
      createSuperAdminRefreshToken: jest
        .fn<() => Promise<string>>()
        .mockResolvedValue('new-refresh'),
      decodeRefreshToken: jest.fn().mockReturnValue({
        userId: 5,
        sessionId: 'sess-1',
        role: 'super-admin',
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
    } as unknown as SuperAdminSessionsRepository;

    const refreshUseCase = new SuperAdminRefreshTokenUseCase(
      jwtAdapter,
      sessionsRepository,
    );
    const payload = {
      userId: 5,
      sessionId: 'sess-1',
      role: 'super-admin' as const,
      iat: 500,
      exp: 1500,
    };

    const rotated = await refreshUseCase.execute(
      new SuperAdminRefreshTokenCommand(payload),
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

    const logoutUseCase = new SuperAdminLogoutUseCase(sessionsRepository);
    await logoutUseCase.execute(new SuperAdminLogoutCommand(payload));
    expect(deleteById).toHaveBeenCalledWith('sess-1', 5);
  });

  it('validates SuperAdminGuard and SuperAdminRefreshTokenGuard invariants', async () => {
    const jwtAdapter = {
      verifySuperAdminAccessToken: jest
        .fn<
          () => Promise<{
            userId: number;
            role: 'super-admin';
            iat: number;
            exp: number;
          }>
        >()
        .mockResolvedValue({
          userId: 3,
          role: 'super-admin',
          iat: 1,
          exp: 2,
        }),
      verifySuperAdminRefreshToken: jest
        .fn<
          () => Promise<{
            userId: number;
            sessionId: string;
            role: 'super-admin';
            iat: number;
            exp: number;
          }>
        >()
        .mockResolvedValue({
          userId: 3,
          sessionId: 'sess-3',
          role: 'super-admin',
          iat: 10,
          exp: 20,
        }),
    } as unknown as JwtAdapter;

    const superAdminsRepository = {
      findById: jest
        .fn<() => Promise<{ id: number } | null>>()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 3 }),
    } as unknown as SuperAdminsRepository;

    const accessGuard = new SuperAdminGuard(jwtAdapter, superAdminsRepository);
    const accessReq: Record<string, unknown> = {
      headers: { authorization: 'Bearer token-123' },
    };

    await expect(
      accessGuard.canActivate(createHttpContext(accessReq)),
    ).rejects.toMatchObject({
      errorCode: ErrorStatus.SUPER_ADMIN_INVALID_CREDENTIALS,
    });
    await expect(
      accessGuard.canActivate(createHttpContext(accessReq)),
    ).resolves.toBe(true);
    expect(accessReq.superAdmin).toEqual({
      userId: 3,
      role: 'super-admin',
      iat: 1,
      exp: 2,
    });

    const sessionsRepository = {
      findActiveById: jest
        .fn<() => Promise<{ superAdminId: number; expiresAt: Date } | null>>()
        .mockResolvedValueOnce({
          superAdminId: 3,
          expiresAt: new Date(999 * 1000),
        })
        .mockResolvedValueOnce({
          superAdminId: 3,
          expiresAt: new Date(20 * 1000),
        }),
    } as unknown as SuperAdminSessionsRepository;

    const refreshGuard = new SuperAdminRefreshTokenGuard(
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

  it('validates SuperAdminLoginDto with default super-admin credentials', () => {
    const validDto = plainToInstance(SuperAdminLoginDto, {
      email: 'admin@gmail.com',
      password: 'admin',
    });
    expect(validateSync(validDto)).toHaveLength(0);

    const shortPasswordDto = plainToInstance(SuperAdminLoginDto, {
      email: 'admin@gmail.com',
      password: '1234',
    });
    expect(validateSync(shortPasswordDto).length).toBeGreaterThan(0);
  });
});
