import type { SubscriptionHistoryItemContract } from './subscription-history.contract.js';

export type AdminPaymentSortField =
  'username' | 'date' | 'amount' | 'paymentMethod';

export type GetAdminPaymentsContract = {
  page: number;
  pageSize: number;
  searchByUsername?: string;
  sortBy: AdminPaymentSortField;
  sortDirection: 'asc' | 'desc';
};

export type AdminPaymentContract = SubscriptionHistoryItemContract & {
  userId: string;
  username: string;
};

export type AdminPaymentsPageContract = {
  items: AdminPaymentContract[];
  totalCount: number;
  page: number;
  pageSize: number;
};
