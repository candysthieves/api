import type { User } from '../../../../generated/prisma/client.js';
import { AdminUserStatus } from '../../../../generated/prisma/enums.js';
import {
  AdminProfileViewType,
  UserProfileViewType,
} from '../view-types/auth/profile-view.type.js';
import type { AdminUserViewType } from '../../../admin/api/view-types/admin-user-view.type.js';

export class AuthMapper {
  static toProfileView(
    user: User & { banReason?: { name: string } | null },
  ): UserProfileViewType {
    return {
      id: String(user.id),
      email: user.email,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      isEmailConfirmed: user.isEmailConfirmed,
      isVerified: user.isPavelDurov,
      isBanned: user.isBanned,
      banReason: user.banReason?.name ?? null,
      subscription_type: user.paymentStatus,
    };
  }

  private static resolveAdminStatus(permissions: string[]): AdminUserStatus {
    return permissions.includes('X')
      ? (AdminUserStatus?.ADMIN ?? ('ADMIN' as AdminUserStatus))
      : (AdminUserStatus?.MODERATOR ?? ('MODERATOR' as AdminUserStatus));
  }

  static toAdminProfileView(Admin: {
    id: number;
    email: string;
    status: AdminUserStatus;
    createdAt: Date;
    permissions: { permission: { code: string } }[];
  }): AdminProfileViewType {
    const permissions = Admin.permissions.map((p) => p.permission.code);

    return {
      id: String(Admin.id),
      email: Admin.email,
      status: AuthMapper.resolveAdminStatus(permissions),
      createdAt: Admin.createdAt,
      permissions,
    };
  }

  static toAdminUserView(admin: {
    id: number;
    email: string;
    createdAt: Date;
    updatedAt: Date;
    permissions: { permission: { code: string } }[];
  }): AdminUserViewType {
    const permissions = admin.permissions.map(
      ({ permission }) => permission.code,
    );

    return {
      id: admin.id,
      email: admin.email,
      status: AuthMapper.resolveAdminStatus(permissions),
      permissions,
      createdAt: admin.createdAt,
      updatedAt: admin.updatedAt,
    };
  }
}
