import { ObjectType, Field, ID, Int } from '@nestjs/graphql';
import { PostFileModel } from '../../../user-accounts/api/models/post-file.model.js';

@ObjectType('Post')
export class PostModel {
  @Field(() => ID)
  id: string;

  @Field(() => String)
  description: string;

  @Field(() => [PostFileModel], { nullable: 'itemsAndList' })
  images?: (PostFileModel | null)[];

  @Field(() => PostFileModel, { nullable: true })
  preview?: PostFileModel | null;

  @Field(() => Int)
  userId: number;

  @Field(() => Date)
  createdAt: Date;

  @Field(() => Date)
  updatedAt: Date;
}

@ObjectType('AdminPostUser')
export class AdminPostUserModel {
  @Field(() => ID)
  userId: string;

  @Field(() => String)
  username: string;

  @Field(() => PostFileModel, { nullable: true })
  avatarPreviewUrl: PostFileModel | null;

  @Field(() => Boolean)
  isBanned: boolean;
}

@ObjectType('AdminPost')
export class AdminPostModel extends PostModel {
  @Field(() => AdminPostUserModel)
  user: AdminPostUserModel;
}
