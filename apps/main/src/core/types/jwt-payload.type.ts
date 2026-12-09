export type JwtAccessPayload = {
  userId: number;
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
  adminId: number;
  permissions?: string[];
  iat: number;
  exp: number;
};

export type JwtAdminRefreshPayload = {
  adminId: number;
  sessionId: string;
  permissions?: string[];
  iat: number;
  exp: number;
};
