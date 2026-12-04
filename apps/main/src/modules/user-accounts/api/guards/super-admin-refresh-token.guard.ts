import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtAdapter } from '../../../../core/adapters/jwt.adapter.js';
import { SuperAdminJwtRefreshPayload } from '../../../../core/types/jwt-payload.type.js';
import { RequestWithSuperAdmin } from '../../../../core/types/request-with-user.type.js';
import { DomainExceptions } from '../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../core/exceptions/domain-exception-code.js';
import { SuperAdminSessionsRepository } from '../../infrastructure/repositories/super-admin-repositories/super-admin-sessions.repository.js';

@Injectable()
export class SuperAdminRefreshTokenGuard implements CanActivate {
  constructor(
    private readonly jwtAdapter: JwtAdapter,
    private readonly sessionsRepository: SuperAdminSessionsRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<RequestWithSuperAdmin>();
    const cookies = req.cookies as { refreshToken?: string };
    const token = cookies?.refreshToken;

    if (!token) {
      DomainExceptions.unauthorized(
        ErrorStatus.REFRESH_TOKEN_MISSING,
        'refreshToken',
        'Refresh token is missing',
      );
    }

    const payload: SuperAdminJwtRefreshPayload =
      await this.jwtAdapter.verifySuperAdminRefreshToken(token);

    const session = await this.sessionsRepository.findActiveById(
      payload.sessionId,
    );
    if (!session) {
      DomainExceptions.unauthorized(
        ErrorStatus.SESSION_NOT_FOUND,
        'session',
        'Session not found',
      );
    }

    if (session.superAdminId !== payload.superAdminId) {
      DomainExceptions.unauthorized(
        ErrorStatus.SESSION_USER_MISMATCH,
        'session',
        'Session does not belong to this super admin',
      );
    }

    if (session.expiresAt.getTime() !== payload.exp * 1000) {
      DomainExceptions.invalidToken(
        ErrorStatus.REFRESH_TOKEN_INVALID,
        'token',
        'Invalid refresh token',
      );
    }

    req.superAdmin = {
      superAdminId: payload.superAdminId,
      sessionId: payload.sessionId,
      role: payload.role,
      iat: payload.iat,
      exp: payload.exp,
    };

    return true;
  }
}
