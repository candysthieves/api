export type UserProfileViewType = {
  id: string;
  email: string;
  username: string;
  firstName: string | null;
  lastName: string | null;
  isEmailConfirmed: boolean;
  subscription_type: 'Personal' | 'Business';
};

export type SuperAdminProfileViewType = {
  id: string;
  email: string;
  createdAt: Date;
};
