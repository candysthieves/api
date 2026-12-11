import type { AdminUserStatus } from '../../../../../generated/prisma/client.js';

export type UserProfileViewType = {
  id: string;
  email: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  isEmailConfirmed: boolean;
  subscription_type: 'Personal' | 'Business';
};

export type AdminProfileViewType = {
  id: string;
  email: string;
  status: AdminUserStatus;
  createdAt: Date;
  permissions: string[];
};
