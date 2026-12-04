export type UserRole = 'user' | 'super-admin';

export type JwtRefreshPayload = {
  userId: number;
  sessionId: string;
  role?: 'user';
  iat: number;
  exp: number;
};

export type JwtAccessPayload = {
  userId: number;
  role?: 'user';
  iat: number;
  exp: number;
};

export type SuperAdminJwtAccessPayload = {
  superAdminId: number;
  role: 'super-admin';
  iat: number;
  exp: number;
};

export type SuperAdminJwtRefreshPayload = {
  superAdminId: number;
  sessionId: string;
  role: 'super-admin';
  iat: number;
  exp: number;
};

export type MeJwtPayload =
  | {
      role: 'user';
      userId: number;
      iat: number;
      exp: number;
    }
  | SuperAdminJwtAccessPayload;
