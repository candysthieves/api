import { AdminUser, User } from '../../../../generated/prisma/client.js';
import {
  AdminProfileViewType,
  UserProfileViewType,
} from '../view-types/auth/profile-view.type.js';

export class AuthMapper {
  static toProfileView(user: User): UserProfileViewType {
    return {
      id: String(user.id),
      email: user.email,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      isEmailConfirmed: user.isEmailConfirmed,
      subscription_type: user.paymentStatus,
    };
  }

  static toAdminProfileView(Admin: AdminUser): AdminProfileViewType {
    return {
      id: String(Admin.id),
      email: Admin.email,
      createdAt: Admin.createdAt,
    };
  }
}
