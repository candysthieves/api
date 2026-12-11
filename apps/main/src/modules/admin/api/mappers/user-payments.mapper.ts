import type {
  AdminPaymentsPageContract,
  PaymentHistoryStatus,
  SubscriptionHistoryItemContract,
} from '@libs/contracts';
import {
  PaymentHistoryStatusEnum,
  UserPaymentModel,
} from '../../../user-accounts/api/models/user-payment.model.js';
import type { AdminPaymentsPageModel } from '../models/admin-payments.model.js';

const PAYMENT_STATUSES: Record<PaymentHistoryStatus, PaymentHistoryStatusEnum> =
  {
    pending: PaymentHistoryStatusEnum.PENDING,
    succeeded: PaymentHistoryStatusEnum.SUCCEEDED,
    canceled: PaymentHistoryStatusEnum.CANCELED,
    failed: PaymentHistoryStatusEnum.FAILED,
  };

export class UserPaymentsMapper {
  static toGraphQLAdminPaymentsPage(
    page: AdminPaymentsPageContract,
  ): AdminPaymentsPageModel {
    return {
      ...page,
      items: page.items.map((payment) => ({
        ...this.toGraphQLUserPaymentModel(payment),
        userId: payment.userId,
        username: payment.username,
      })),
    };
  }

  static toGraphQLUserPaymentModel(
    payment: SubscriptionHistoryItemContract,
  ): UserPaymentModel {
    return {
      id: payment.id,
      date: payment.date,
      paymentDate: payment.paymentDate,
      subscriptionEndDate: payment.subscriptionEndDate,
      price: payment.price,
      currency: payment.currency,
      subscriptionName: payment.subscriptionName,
      subscriptionType: payment.subscriptionType,
      paymentService: payment.paymentService,
      status: PAYMENT_STATUSES[payment.status],
    };
  }
}
