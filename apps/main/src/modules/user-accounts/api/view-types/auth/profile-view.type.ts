import type { AdminUserStatus } from '../../../../admin/api/view-types/admin-user-view.type.js';

export type UserProfileViewType = {
  id: string;
  email: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  isEmailConfirmed: boolean;
  isVerified: boolean;
  isBanned: boolean;
  banReason: string | null;
  subscription_type: 'Personal' | 'Business';
};

export type AdminProfileViewType = {
  id: string;
  email: string;
  status: AdminUserStatus;
  createdAt: Date;
  permissions: string[];
};
