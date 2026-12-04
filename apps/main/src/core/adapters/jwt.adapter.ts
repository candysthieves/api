import { Injectable } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import {
  JwtAccessPayload,
  JwtRefreshPayload,
  MeJwtPayload,
  SuperAdminJwtAccessPayload,
  SuperAdminJwtRefreshPayload,
} from '../types/jwt-payload.type.js';
import { DomainExceptions } from '../exceptions/domain-exceptions.js';
import { ErrorStatus } from '../exceptions/domain-exception-code.js';

type RawJwtPayload = {
  userId?: unknown;
  superAdminId?: unknown;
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
      { superAdminId: String(superAdminId), role: 'super-admin' as const },
      {
        secret: this.jwt_secret_key,
        expiresIn: this.jwt_expires_in,
      },
    );
  }

  async createSuperAdminRefreshToken(superAdminId: number, sessionId: string) {
    return this.jwtService.signAsync(
      {
        superAdminId: String(superAdminId),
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
    return this.extractUserAccessPayload(payload);
  }

  async verifySuperAdminAccessToken(
    accessToken: string,
  ): Promise<SuperAdminJwtAccessPayload> {
    const payload = await this.verifyRawToken(
      accessToken,
      this.jwt_secret_key,
      'access',
    );
    return this.extractSuperAdminAccessPayload(payload);
  }

  async verifyMeAccessToken(accessToken: string): Promise<MeJwtPayload> {
    const payload = await this.verifyRawToken(
      accessToken,
      this.jwt_secret_key,
      'access',
    );
    if (payload.role === 'super-admin') {
      return this.extractSuperAdminAccessPayload(payload);
    }
    const userPayload = this.extractUserAccessPayload(payload);
    return {
      role: 'user',
      userId: userPayload.userId,
      iat: userPayload.iat,
      exp: userPayload.exp,
    };
  }

  decodeRefreshToken(refreshToken: string): JwtRefreshPayload {
    const payload = this.jwtService.decode<JwtRefreshPayload>(refreshToken);
    return { ...payload, userId: Number(payload.userId) };
  }

  decodeSuperAdminRefreshToken(
    refreshToken: string,
  ): SuperAdminJwtRefreshPayload {
    const payload =
      this.jwtService.decode<SuperAdminJwtRefreshPayload>(refreshToken);
    return { ...payload, superAdminId: Number(payload.superAdminId) };
  }

  async verifyRefreshToken(refreshToken: string): Promise<JwtRefreshPayload> {
    const payload = await this.verifyRawToken(
      refreshToken,
      this.jwt_secret_refresh_key,
      'refresh',
    );
    const userId = Number(payload.userId);
    const isUserRole = payload.role === undefined || payload.role === 'user';
    if (
      !isUserRole ||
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
      role: 'user',
      iat: payload.iat,
      exp: payload.exp,
    };
  }

  async verifySuperAdminRefreshToken(
    refreshToken: string,
  ): Promise<SuperAdminJwtRefreshPayload> {
    const payload = await this.verifyRawToken(
      refreshToken,
      this.jwt_secret_refresh_key,
      'refresh',
    );
    const superAdminId = Number(payload.superAdminId);
    if (
      payload.role !== 'super-admin' ||
      !Number.isInteger(superAdminId) ||
      superAdminId <= 0 ||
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
      superAdminId,
      sessionId: payload.sessionId,
      role: 'super-admin',
      iat: payload.iat,
      exp: payload.exp,
    };
  }

  private extractUserAccessPayload(payload: RawJwtPayload): JwtAccessPayload {
    const userId = Number(payload.userId);
    const isUserRole = payload.role === undefined || payload.role === 'user';
    if (!isUserRole || !Number.isInteger(userId) || userId <= 0) {
      DomainExceptions.invalidToken(
        ErrorStatus.ACCESS_TOKEN_INVALID,
        'token',
        'Invalid access token',
      );
    }
    return { userId, role: 'user', iat: payload.iat, exp: payload.exp };
  }

  private extractSuperAdminAccessPayload(
    payload: RawJwtPayload,
  ): SuperAdminJwtAccessPayload {
    const superAdminId = Number(payload.superAdminId);
    if (
      payload.role !== 'super-admin' ||
      !Number.isInteger(superAdminId) ||
      superAdminId <= 0
    ) {
      DomainExceptions.invalidToken(
        ErrorStatus.ACCESS_TOKEN_INVALID,
        'token',
        'Invalid access token',
      );
    }
    return {
      superAdminId,
      role: 'super-admin',
      iat: payload.iat,
      exp: payload.exp,
    };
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
