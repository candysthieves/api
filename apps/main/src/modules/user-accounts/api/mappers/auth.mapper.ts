import { AdminUserStatus, User } from '../../../../generated/prisma/client.js';
import {
  AdminProfileViewType,
  UserProfileViewType,
} from '../view-types/auth/profile-view.type.js';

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

  static toAdminProfileView(Admin: {
    id: number;
    email: string;
    status: AdminUserStatus;
    createdAt: Date;
    permissions: { permission: { code: string } }[];
  }): AdminProfileViewType {
    return {
      id: String(Admin.id),
      email: Admin.email,
      status: Admin.status,
      createdAt: Admin.createdAt,
      permissions: Admin.permissions.map((p) => p.permission.code),
    };
  }
}
