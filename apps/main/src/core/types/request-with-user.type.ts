import { Request } from 'express';
import {
  JwtAccessPayload,
  JwtAdminAccessPayload,
  JwtAdminRefreshPayload,
  JwtRefreshPayload,
} from './jwt-payload.type.js';

export type RequestWithUser<T = JwtRefreshPayload> = Request & {
  user: T;
};

export type RequestWithSuperAdmin<
  T = JwtAdminAccessPayload | JwtAdminRefreshPayload,
> = Request & {
  superAdmin: T;
};
