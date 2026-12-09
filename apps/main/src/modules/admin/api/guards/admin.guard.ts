import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtAdapter } from '../../../../core/adapters/jwt.adapter.js';
import { DomainExceptions } from '../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../core/exceptions/domain-exception-code.js';
import { getAdminRequest } from '../helpers/get-admin-request.helper.js';
import { JwtAdminAccessPayload } from '../../../../core/types/jwt-payload.type.js';
import { AdminsRepository } from '../../infrastructure/repositories/admin-repositories/admins.repository.js';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(
    private readonly jwtAdapter: JwtAdapter,
    private readonly AdminsRepository: AdminsRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = getAdminRequest(context);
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
    const payload: JwtAdminAccessPayload =
      await this.jwtAdapter.verifyAccessToken(accessToken);

    const Admin = await this.AdminsRepository.findById(payload.userId);
    if (!Admin) {
      DomainExceptions.unauthorized(
        ErrorStatus.ADMIN_INVALID_CREDENTIALS,
        'Admin',
        'Admin not found',
      );
    }

    request.admin = { ...payload };
    return true;
  }
}
