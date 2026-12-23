import { ObjectType, Field, ID } from '@nestjs/graphql';
import { PostsPageModel } from './posts-page.model.js';
import { UserPaymentsPageModel } from './user-payments-page.model.js';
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

  @Field(() => PostsPageModel, { nullable: true })
  posts?: PostsPageModel;

  @Field(() => UserPaymentsPageModel, { nullable: true })
  payments?: UserPaymentsPageModel;
}
