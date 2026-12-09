import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { JwtAdminRefreshPayload } from '../../../../../core/types/jwt-payload.type.js';
import { JwtAdapter } from '../../../../../core/adapters/jwt.adapter.js';
import { AccessAndRefreshTokensType } from '../../../../../core/types/access-and-refresh-tokens.type.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { AdminSessionsRepository } from '../../../infrastructure/repositories/admin-repositories/admin-sessions.repository.js';
import { AdminsRepository } from '../../../infrastructure/repositories/admin-repositories/admins.repository.js';

export class AdminRefreshTokenCommand {
  constructor(public readonly payload: JwtAdminRefreshPayload) {}
}

@CommandHandler(AdminRefreshTokenCommand)
export class AdminRefreshTokenUseCase implements ICommandHandler<
  AdminRefreshTokenCommand,
  AccessAndRefreshTokensType
> {
  constructor(
    private readonly jwtAdapter: JwtAdapter,
    private readonly sessionsRepository: AdminSessionsRepository,
    private readonly adminsRepository: AdminsRepository,
  ) {}

  async execute({
    payload,
  }: AdminRefreshTokenCommand): Promise<AccessAndRefreshTokensType> {
    const admin = await this.adminsRepository.findByIdWithPermissions(
      payload.userId,
    );
    if (!admin) {
      DomainExceptions.unauthorized(
        ErrorStatus.ADMIN_INVALID_CREDENTIALS,
        'admin',
        'Admin not found',
      );
    }

    const permissions = admin.permissions.map(
      ({ permission }) => permission.code,
    );
    const accessToken = await this.jwtAdapter.createAdminAccessToken(
      payload.userId,
      permissions,
    );
    const refreshToken = await this.jwtAdapter.createAdminRefreshToken(
      payload.userId,
      payload.sessionId,
      permissions,
    );
    const refreshPayload = this.jwtAdapter.decodeRefreshToken(refreshToken);
    const wasUpdated = await this.sessionsRepository.updateTokenDates(
      payload.sessionId,
      new Date(refreshPayload.iat * 1000),
      new Date(refreshPayload.exp * 1000),
    );

    if (!wasUpdated) {
      DomainExceptions.unauthorized(
        ErrorStatus.SESSION_NOT_FOUND,
        'session',
        'Session not found',
      );
    }

    return { accessToken, refreshToken };
  }
}
