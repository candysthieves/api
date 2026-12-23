import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UserPaymentModel } from '../../../user-accounts/api/models/user-payment.model.js';

@ObjectType('UserPaymentsPage')
export class UserPaymentsPageModel {
  @Field(() => [UserPaymentModel])
  items: UserPaymentModel[];

  @Field(() => Int)
  totalCount: number;

  @Field(() => Int)
  totalPages: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  pageSize: number;
}
