export type JwtAccessPayload = {
  userId: number;
  permissions?: string[];
  iat: number;
  exp: number;
};

export type JwtRefreshPayload = {
  userId: number;
  sessionId: string;
  iat: number;
  exp: number;
};

export type JwtAdminAccessPayload = {
  userId: number;
  permissions?: string[];
  iat: number;
  exp: number;
};

export type JwtAdminRefreshPayload = {
  userId: number;
  sessionId: string;
  permissions?: string[];
  iat: number;
  exp: number;
};
