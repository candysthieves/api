import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtAdapter } from '../../../../core/adapters/jwt.adapter.js';
import { DomainExceptions } from '../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../core/exceptions/domain-exception-code.js';
import { RequestWithSuperAdmin } from '../../../../core/types/request-with-user.type.js';
import { SuperAdminJwtAccessPayload } from '../../../../core/types/jwt-payload.type.js';
import { SuperAdminsRepository } from '../../infrastructure/repositories/super-admin-repositories/super-admins.repository.js';

@Injectable()
export class SuperAdminGuard implements CanActivate {
  constructor(
    private readonly jwtAdapter: JwtAdapter,
    private readonly superAdminsRepository: SuperAdminsRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithSuperAdmin>();
    const authHeader: string | undefined = request.headers.authorization;
    const match = authHeader?.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
      DomainExceptions.unauthorized(
        ErrorStatus.SESSION_NOT_FOUND,
        'session',
        'Session not found',
      );
    }

    const [, accessToken] = match;
    const payload: SuperAdminJwtAccessPayload =
      await this.jwtAdapter.verifySuperAdminAccessToken(accessToken);

    const superAdmin = await this.superAdminsRepository.findById(
      payload.superAdminId,
    );
    if (!superAdmin) {
      DomainExceptions.unauthorized(
        ErrorStatus.INVALID_CREDENTIALS,
        'superAdmin',
        'Super admin not found',
      );
    }

    request.superAdmin = { ...payload };
    return true;
  }
}
