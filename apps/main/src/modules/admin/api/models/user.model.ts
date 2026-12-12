import { ObjectType, Field, ID, Int } from '@nestjs/graphql';
import { PostModel } from './post.model.js';
import { UserPaymentModel } from '../../../user-accounts/api/models/user-payment.model.js';

@ObjectType('User')
export class UserModel {
  @Field(() => ID)
  id: number;

  @Field(() => String)
  username: string;

  @Field(() => String)
  email: string;

  @Field(() => String, { nullable: true })
  firstName?: string | null;

  @Field(() => String, { nullable: true })
  lastName?: string | null;

  @Field(() => Boolean)
  isBanned: boolean;

  @Field(() => Boolean)
  isVerified: boolean;

  @Field(() => Date)
  createdAt: Date;

  @Field(() => [PostModel], { nullable: 'itemsAndList' })
  posts?: PostModel[];

  @Field(() => [UserPaymentModel], { nullable: 'itemsAndList' })
  payments?: UserPaymentModel[];
}
