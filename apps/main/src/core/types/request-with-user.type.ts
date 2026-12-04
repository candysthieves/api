import { Request } from 'express';
import { JwtAccessPayload, JwtRefreshPayload } from './jwt-payload.type.js';

export type RequestWithUser<T = JwtRefreshPayload> = Request & {
  user: T;
};

export type RequestWithSuperAdmin<T = JwtAccessPayload | JwtRefreshPayload> =
  Request & {
    superAdmin: T;
  };

export type RequestWithMeAuth = Request & {
  meAuth: JwtAccessPayload;
};
