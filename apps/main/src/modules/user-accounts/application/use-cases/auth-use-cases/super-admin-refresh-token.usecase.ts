import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { SuperAdminJwtRefreshPayload } from '../../../../../core/types/jwt-payload.type.js';
import { JwtAdapter } from '../../../../../core/adapters/jwt.adapter.js';
import { AccessAndRefreshTokensType } from '../../../../../core/types/access-and-refresh-tokens.type.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { SuperAdminSessionsRepository } from '../../../infrastructure/repositories/super-admin-repositories/super-admin-sessions.repository.js';

export class SuperAdminRefreshTokenCommand {
  constructor(public readonly payload: SuperAdminJwtRefreshPayload) {}
}

@CommandHandler(SuperAdminRefreshTokenCommand)
export class SuperAdminRefreshTokenUseCase implements ICommandHandler<
  SuperAdminRefreshTokenCommand,
  AccessAndRefreshTokensType
> {
  constructor(
    private readonly jwtAdapter: JwtAdapter,
    private readonly sessionsRepository: SuperAdminSessionsRepository,
  ) {}

  async execute({
    payload,
  }: SuperAdminRefreshTokenCommand): Promise<AccessAndRefreshTokensType> {
    const accessToken = await this.jwtAdapter.createSuperAdminAccessToken(
      payload.superAdminId,
    );
    const refreshToken = await this.jwtAdapter.createSuperAdminRefreshToken(
      payload.superAdminId,
      payload.sessionId,
    );
    const refreshPayload =
      this.jwtAdapter.decodeSuperAdminRefreshToken(refreshToken);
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
