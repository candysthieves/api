import { type JwtAccessPayload } from '../types/jwt-payload.type.js';

export function hasAdminPermission(
  user: JwtAccessPayload,
  permission: string,
): boolean {
  return (
    Array.isArray(user.permissions) &&
    (user.permissions.includes('X') || user.permissions.includes(permission))
  );
}
