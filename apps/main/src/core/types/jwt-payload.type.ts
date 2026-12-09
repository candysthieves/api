export type JwtAccessPayload = {
  userId: number;
  permissions?: string[];
  iat: number;
  exp: number;
};

export type JwtRefreshPayload = {
  userId: number;
  sessionId: string;
  permissions?: string[];
  iat: number;
  exp: number;
};
