import { ObjectType, Field, ID } from '@nestjs/graphql';
import { PostModel } from './post.model.js';
import { UserPaymentModel } from '../../../user-accounts/api/models/user-payment.model.js';
import { AvatarModel } from './avatar.model.js';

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

  @Field(() => AvatarModel, { nullable: true })
  avatarUrl?: AvatarModel | null;

  @Field(() => AvatarModel, { nullable: true })
  avatarPreviewUrl?: AvatarModel | null;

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
