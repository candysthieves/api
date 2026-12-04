import { Injectable } from '@nestjs/common';
import { JwtAdapter } from '../../../../core/adapters/jwt.adapter.js';
import { AppConfig } from '../../../../app.config.js';
import { AccessAndRefreshTokensType } from '../../../../core/types/access-and-refresh-tokens.type.js';
import { SuperAdminSessionsRepository } from '../../infrastructure/repositories/super-admin-repositories/super-admin-sessions.repository.js';

@Injectable()
export class SuperAdminAuthSessionService {
  constructor(
    private readonly sessionsRepository: SuperAdminSessionsRepository,
    private readonly jwtAdapter: JwtAdapter,
    private readonly config: AppConfig,
  ) {}

  async createSessionAndTokens(
    superAdminId: number,
    ip: string,
    userAgent: string,
  ): Promise<AccessAndRefreshTokensType> {
    const now = new Date();
    const session = await this.sessionsRepository.create({
      superAdmin: { connect: { id: superAdminId } },
      deviceName: userAgent,
      ip,
      issuedAt: now,
      expiresAt: new Date(now.getTime() + this.config.refreshTokenMaxAge),
    });

    const accessToken =
      await this.jwtAdapter.createSuperAdminAccessToken(superAdminId);
    const refreshToken = await this.jwtAdapter.createSuperAdminRefreshToken(
      superAdminId,
      session.id,
    );
    const refreshPayload =
      this.jwtAdapter.decodeSuperAdminRefreshToken(refreshToken);

    await this.sessionsRepository.updateTokenDates(
      session.id,
      new Date(refreshPayload.iat * 1000),
      new Date(refreshPayload.exp * 1000),
    );

    return { accessToken, refreshToken };
  }
}
