import { ObjectType, Field, ID, Int, registerEnumType } from '@nestjs/graphql';

export enum PaymentHistoryStatusEnum {
  PENDING = 'pending',
  SUCCEEDED = 'succeeded',
  CANCELED = 'canceled',
  FAILED = 'failed',
}

registerEnumType(PaymentHistoryStatusEnum, {
  name: 'PaymentHistoryStatus',
  description: 'Payment transaction status',
});

@ObjectType('UserPayment')
export class UserPaymentModel {
  @Field(() => ID)
  id: string;

  @Field(() => String, { description: 'Payment attempt creation date' })
  date: string;

  @Field(() => String, {
    nullable: true,
    description: 'Payment date, or null if the attempt has not been paid',
  })
  paymentDate?: string | null;

  @Field(() => String, {
    nullable: true,
    description: 'Subscription end date; null without a payment date',
  })
  subscriptionEndDate?: string | null;

  @Field(() => Int, { description: 'Payment amount in minor units' })
  price: number;

  @Field(() => String)
  currency: string;

  @Field(() => String)
  subscriptionName: string;

  @Field(() => String)
  subscriptionType: string;

  @Field(() => String)
  paymentService: string;

  @Field(() => PaymentHistoryStatusEnum)
  status: PaymentHistoryStatusEnum;
}
