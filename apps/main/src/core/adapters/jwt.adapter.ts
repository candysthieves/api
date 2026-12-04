import { Injectable } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import {
  JwtAccessPayload,
  JwtRefreshPayload,
} from '../types/jwt-payload.type.js';
import { DomainExceptions } from '../exceptions/domain-exceptions.js';
import { ErrorStatus } from '../exceptions/domain-exception-code.js';

type RawJwtPayload = {
  userId?: unknown;
  sessionId?: unknown;
  role?: unknown;
  iat: number;
  exp: number;
};

@Injectable()
export class JwtAdapter {
  private readonly jwt_secret_key: string;
  private readonly jwt_secret_refresh_key: string;
  private readonly jwt_expires_in: JwtSignOptions['expiresIn'];
  private readonly jwt_refresh_expires_in: JwtSignOptions['expiresIn'];

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {
    this.jwt_secret_key = this.configService.getOrThrow('JWT_SECRET_KEY');
    this.jwt_secret_refresh_key = this.configService.getOrThrow(
      'JWT_SECRET_REFRESH_KEY',
    );
    this.jwt_expires_in = this.configService.getOrThrow('JWT_EXPIRES_IN');
    this.jwt_refresh_expires_in = this.configService.getOrThrow(
      'JWT_REFRESH_EXPIRES_IN',
    );
  }

  async createAccessToken(userId: number) {
    const payload = { userId: String(userId), role: 'user' as const };

    return this.jwtService.signAsync(payload, {
      secret: this.jwt_secret_key,
      expiresIn: this.jwt_expires_in,
    });
  }

  async createRefreshToken(userId: number, sessionId: string) {
    const payload = {
      userId: String(userId),
      sessionId,
      role: 'user' as const,
    };

    return this.jwtService.signAsync(payload, {
      secret: this.jwt_secret_refresh_key,
      expiresIn: this.jwt_refresh_expires_in,
    });
  }

  async createSuperAdminAccessToken(superAdminId: number) {
    return this.jwtService.signAsync(
      { userId: String(superAdminId), role: 'super-admin' as const },
      {
        secret: this.jwt_secret_key,
        expiresIn: this.jwt_expires_in,
      },
    );
  }

  async createSuperAdminRefreshToken(superAdminId: number, sessionId: string) {
    return this.jwtService.signAsync(
      {
        userId: String(superAdminId),
        sessionId,
        role: 'super-admin' as const,
      },
      {
        secret: this.jwt_secret_refresh_key,
        expiresIn: this.jwt_refresh_expires_in,
      },
    );
  }

  async verifyAccessToken(accessToken: string): Promise<JwtAccessPayload> {
    const payload = await this.verifyRawToken(
      accessToken,
      this.jwt_secret_key,
      'access',
    );
    return this.extractAccessPayload(payload, 'user');
  }

  async verifySuperAdminAccessToken(
    accessToken: string,
  ): Promise<JwtAccessPayload> {
    const payload = await this.verifyRawToken(
      accessToken,
      this.jwt_secret_key,
      'access',
    );
    return this.extractAccessPayload(payload, 'super-admin');
  }

  async verifyMeAccessToken(accessToken: string): Promise<JwtAccessPayload> {
    const payload = await this.verifyRawToken(
      accessToken,
      this.jwt_secret_key,
      'access',
    );
    const expectedRole =
      payload.role === 'super-admin' ? 'super-admin' : 'user';
    return this.extractAccessPayload(payload, expectedRole);
  }

  decodeRefreshToken(refreshToken: string): JwtRefreshPayload {
    const payload = this.jwtService.decode<JwtRefreshPayload>(refreshToken);
    return { ...payload, userId: Number(payload.userId) };
  }

  async verifyRefreshToken(refreshToken: string): Promise<JwtRefreshPayload> {
    const payload = await this.verifyRawToken(
      refreshToken,
      this.jwt_secret_refresh_key,
      'refresh',
    );
    return this.extractRefreshPayload(payload, 'user');
  }

  async verifySuperAdminRefreshToken(
    refreshToken: string,
  ): Promise<JwtRefreshPayload> {
    const payload = await this.verifyRawToken(
      refreshToken,
      this.jwt_secret_refresh_key,
      'refresh',
    );
    return this.extractRefreshPayload(payload, 'super-admin');
  }

  private extractAccessPayload(
    payload: RawJwtPayload,
    expectedRole: JwtAccessPayload['role'],
  ): JwtAccessPayload {
    const userId = Number(payload.userId);
    if (
      !this.matchesRole(payload.role, expectedRole) ||
      !Number.isInteger(userId) ||
      userId <= 0
    ) {
      DomainExceptions.invalidToken(
        ErrorStatus.ACCESS_TOKEN_INVALID,
        'token',
        'Invalid access token',
      );
    }
    return { userId, role: expectedRole, iat: payload.iat, exp: payload.exp };
  }

  private extractRefreshPayload(
    payload: RawJwtPayload,
    expectedRole: JwtRefreshPayload['role'],
  ): JwtRefreshPayload {
    const userId = Number(payload.userId);
    if (
      !this.matchesRole(payload.role, expectedRole) ||
      !Number.isInteger(userId) ||
      userId <= 0 ||
      typeof payload.sessionId !== 'string' ||
      !payload.sessionId
    ) {
      DomainExceptions.invalidToken(
        ErrorStatus.REFRESH_TOKEN_INVALID,
        'token',
        'Invalid refresh token',
      );
    }
    return {
      userId,
      sessionId: payload.sessionId,
      role: expectedRole,
      iat: payload.iat,
      exp: payload.exp,
    };
  }

  private matchesRole(
    actualRole: unknown,
    expectedRole: JwtAccessPayload['role'],
  ): boolean {
    if (expectedRole === 'user') {
      return actualRole === undefined || actualRole === 'user';
    }
    return actualRole === 'super-admin';
  }

  private async verifyRawToken(
    token: string,
    secret: string,
    kind: 'access' | 'refresh',
  ): Promise<RawJwtPayload> {
    try {
      return await this.jwtService.verifyAsync<RawJwtPayload>(token, {
        secret,
      });
    } catch (error) {
      if (error instanceof Error && error.name === 'TokenExpiredError') {
        DomainExceptions.unauthorized(
          kind === 'access'
            ? ErrorStatus.ACCESS_TOKEN_EXPIRED
            : ErrorStatus.REFRESH_TOKEN_EXPIRED,
          'token',
          kind === 'access'
            ? 'Access token has expired'
            : 'Refresh token has expired',
        );
      }

      if (error instanceof Error && error.name === 'JsonWebTokenError') {
        DomainExceptions.invalidToken(
          kind === 'access'
            ? ErrorStatus.ACCESS_TOKEN_INVALID
            : ErrorStatus.REFRESH_TOKEN_INVALID,
          'token',
          kind === 'access' ? 'Invalid access token' : 'Invalid refresh token',
        );
      }

      throw error;
    }
  }
}
