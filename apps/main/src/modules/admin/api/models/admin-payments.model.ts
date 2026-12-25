import { Field, ID, Int, ObjectType, registerEnumType } from '@nestjs/graphql';
import { PostFileModel } from '../../../user-accounts/api/models/post-file.model.js';
import { UserPaymentModel } from '../../../user-accounts/api/models/user-payment.model.js';

export enum AdminPaymentSortBy {
  USERNAME = 'username',
  DATE = 'date',
  AMOUNT = 'amount',
  PAYMENT_METHOD = 'paymentMethod',
}

registerEnumType(AdminPaymentSortBy, { name: 'AdminPaymentSortBy' });

@ObjectType('AdminPaymentUser')
export class AdminPaymentUserModel {
  @Field(() => ID)
  userId: string;

  @Field(() => String)
  username: string;

  @Field(() => PostFileModel, { nullable: true })
  avatarPreviewUrl: PostFileModel | null;
}

@ObjectType('AdminPayment')
export class AdminPaymentModel extends UserPaymentModel {
  @Field(() => AdminPaymentUserModel)
  user: AdminPaymentUserModel;
}

@ObjectType('AdminPaymentsPage')
export class AdminPaymentsPageModel {
  @Field(() => [AdminPaymentModel])
  items: AdminPaymentModel[];

  @Field(() => Int)
  totalCount: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  pageSize: number;
}
