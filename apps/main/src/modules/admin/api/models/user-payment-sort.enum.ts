import { registerEnumType } from '@nestjs/graphql';

export enum UserPaymentSortBy {
  SUBSCRIPTION_TYPE = 'subscriptionType',
  PRICE = 'price',
  PAYMENT_SERVICE = 'paymentService',
  PAYMENT_DATE = 'paymentDate',
}

registerEnumType(UserPaymentSortBy, {
  name: 'UserPaymentSortBy',
  description: 'Field to sort a user’s payments by',
});
