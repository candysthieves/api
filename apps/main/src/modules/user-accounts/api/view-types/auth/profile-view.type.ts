export type UserProfileViewType = {
  id: string;
  email: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  isEmailConfirmed: boolean;
  subscription_type: 'Personal' | 'Business';
  role: 'user';
};

export type SuperAdminProfileViewType = {
  id: string;
  email: string;
  createdAt: Date;
  role: 'super-admin';
};

export type ProfileViewType = UserProfileViewType | SuperAdminProfileViewType;
