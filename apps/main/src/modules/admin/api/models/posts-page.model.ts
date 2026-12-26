import { Field, Int, ObjectType } from '@nestjs/graphql';
import { AdminPostModel, PostModel } from './post.model.js';

@ObjectType('PostsPage')
export class PostsPageModel {
  @Field(() => [PostModel])
  items: PostModel[];

  @Field(() => Int)
  totalCount: number;

  @Field(() => Int)
  totalPages: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  pageSize: number;
}

@ObjectType('AdminPostsPage')
export class AdminPostsPageModel {
  @Field(() => [AdminPostModel])
  items: AdminPostModel[];

  @Field(() => Int)
  totalCount: number;

  @Field(() => Int)
  totalPages: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  pageSize: number;
}
