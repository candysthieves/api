import { Request } from 'express';
import {
  JwtRefreshPayload,
  MeJwtPayload,
  SuperAdminJwtAccessPayload,
  SuperAdminJwtRefreshPayload,
} from './jwt-payload.type.js';

export type RequestWithUser<T = JwtRefreshPayload> = Request & {
  user: T;
};

export type RequestWithSuperAdmin<
  T = SuperAdminJwtAccessPayload | SuperAdminJwtRefreshPayload,
> = Request & {
  superAdmin: T;
};

export type RequestWithMeAuth = Request & {
  meAuth: MeJwtPayload;
};
