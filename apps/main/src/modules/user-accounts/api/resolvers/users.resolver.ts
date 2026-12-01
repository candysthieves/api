import {
  Resolver,
  Query,
  ResolveField,
  Parent,
  Args,
  Int,
} from '@nestjs/graphql';
import { QueryBus } from '@nestjs/cqrs';
import { UserPaymentModel } from '../models/user-payment.model.js';
import { GetUserPaymentsForGraphQLQuery } from '../../application/query-handler/users/get-user-payments-for-graphql.query-handler.js';
import { UserModel } from '../models/user.model.js';
import { PostModel } from '../models/post.model.js';
import { UserLoadersService } from '../../application/loaders/user-loaders.service.js';
import { GetUserForGraphQLQuery } from '../../application/query-handler/users/get-user-for-graphql.query-handler.js';
import { GetUsersForGraphQLQuery } from '../../application/query-handler/users/get-users-for-graphql.query-handler.js';

@Resolver(() => UserModel)
export class UsersResolver {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly userLoaders: UserLoadersService,
  ) {}

  @Query(() => UserModel, { name: 'user', nullable: true })
  async getUser(
    @Args('id', { type: () => Int }) id: number,
  ): Promise<UserModel | null> {
    return this.queryBus.execute(new GetUserForGraphQLQuery(id));
  }

  @Query(() => [UserModel], { name: 'users' })
  async getUsers(
    @Args('page', { type: () => Int, nullable: true, defaultValue: 1 })
    page?: number,
    @Args('pageSize', { type: () => Int, nullable: true, defaultValue: 8 })
    pageSize?: number,
  ): Promise<UserModel[]> {
    return this.queryBus.execute(new GetUsersForGraphQLQuery(page, pageSize));
  }

  @ResolveField(() => [PostModel])
  async posts(@Parent() user: UserModel): Promise<PostModel[]> {
    return this.userLoaders.postsByUserIdLoader.load(user.id);
  }

  @ResolveField(() => [UserPaymentModel], { nullable: 'itemsAndList' })
  async payments(
    @Parent() user: UserModel,
    @Args('page', { type: () => Int, nullable: true, defaultValue: 1 })
    page?: number,
    @Args('pageSize', { type: () => Int, nullable: true, defaultValue: 6 })
    pageSize?: number,
  ): Promise<UserPaymentModel[]> {
    return this.queryBus.execute(
      new GetUserPaymentsForGraphQLQuery(user.id, page, pageSize),
    );
  }
}
