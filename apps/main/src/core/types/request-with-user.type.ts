import { Request } from 'express';
import {
  JwtAdminAccessPayload,
  JwtAdminRefreshPayload,
  JwtRefreshPayload,
} from './jwt-payload.type.js';

export type RequestWithUser<T = JwtRefreshPayload> = Request & {
  user: T;
};

export type RequestWithAdmin<
  T = JwtAdminAccessPayload | JwtAdminRefreshPayload,
> = Request & {
  admin: T;
};
