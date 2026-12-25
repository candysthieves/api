import type {
  AdminPaymentsPageContract,
  PaymentHistoryStatus,
  SubscriptionHistoryItemContract,
} from '@libs/contracts';
import type { User } from '../../../../generated/prisma/client.js';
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
    users: Pick<User, 'id' | 'avatarPreview'>[],
  ): AdminPaymentsPageModel {
    const previews = new Map(
      users.map(({ id, avatarPreview }) => [String(id), avatarPreview]),
    );
    return {
      ...page,
      items: page.items.map((payment) => ({
        ...this.toGraphQLUserPaymentModel(payment),
        user: {
          userId: payment.userId,
          username: payment.username,
          avatarPreviewUrl: previews.get(payment.userId) ?? null,
        },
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
