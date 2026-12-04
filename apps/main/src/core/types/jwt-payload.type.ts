export type JwtAccessPayload = {
  userId: number;
  role: 'user' | 'super-admin';
  iat: number;
  exp: number;
};

export type JwtRefreshPayload = {
  userId: number;
  sessionId: string;
  role: 'user' | 'super-admin';
  iat: number;
  exp: number;
};
