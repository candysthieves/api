import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UserModel } from './user.model.js';

@ObjectType('UsersPage')
export class UsersPageModel {
  @Field(() => [UserModel])
  items: UserModel[];

  @Field(() => Int)
  totalCount: number;

  @Field(() => Int)
  totalPages: number;

  @Field(() => Int)
  page: number;

  @Field(() => Int)
  pageSize: number;
}
