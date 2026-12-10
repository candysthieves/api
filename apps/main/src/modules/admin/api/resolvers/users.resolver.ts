import {
  Resolver,
  Query,
  ResolveField,
  Parent,
  Args,
  Int,
} from '@nestjs/graphql';
import { QueryBus } from '@nestjs/cqrs';
import { UseGuards } from '@nestjs/common';
import { AdminGuard } from '../guards/admin.guard.js';
import { PermissionsGuard } from '../guards/permissions.guard.js';
import { Permissions } from '../decorators/require-permissions.decorator.js';
import { UserModel } from '../models/user.model.js';
import { SortDirection, UserSortBy } from '../models/user-sort.enum.js';
import { PostModel } from '../models/post.model.js';
import { UserLoadersService } from '../../application/loaders/user-loaders.service.js';
import { GetUserForGraphQLQuery } from '../../application/query-handler/users/get-user-for-graphql.query-handler.js';
import { GetUsersForGraphQLQuery } from '../../application/query-handler/users/get-users-for-graphql.query-handler.js';
import { GetUserPaymentsForGraphQLQuery } from '../../application/query-handler/users/get-user-payments-for-graphql.query-handler.js';
import { UserPaymentModel } from '../../../user-accounts/api/models/user-payment.model.js';

@Resolver(() => UserModel)
@UseGuards(AdminGuard, PermissionsGuard)
@Permissions('users:read')
export class UsersResolver {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly userLoadersService: UserLoadersService,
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
    @Args('searchByUsername', { type: () => String, nullable: true })
    searchByUsername?: string,
    @Args('sortBy', {
      type: () => UserSortBy,
      nullable: true,
      defaultValue: UserSortBy.CREATED_AT,
    })
    sortBy?: UserSortBy,
    @Args('sortDirection', {
      type: () => SortDirection,
      nullable: true,
      defaultValue: SortDirection.DESC,
    })
    sortDirection?: SortDirection,
  ): Promise<UserModel[]> {
    return this.queryBus.execute(
      new GetUsersForGraphQLQuery(
        page,
        pageSize,
        searchByUsername,
        sortBy,
        sortDirection,
      ),
    );
  }

  @ResolveField(() => [PostModel])
  @Permissions('posts:read')
  async posts(@Parent() user: UserModel): Promise<PostModel[]> {
    return this.userLoadersService.postsByUserIdLoader.load(user.id);
  }

  @ResolveField(() => [UserPaymentModel], { nullable: 'itemsAndList' })
  @Permissions('payments:read')
  async payments(
    @Parent() user: UserModel,
    @Args('page', { type: () => Int, nullable: true, defaultValue: 1 })
    page: number | null,
    @Args('pageSize', { type: () => Int, nullable: true, defaultValue: 6 })
    pageSize: number | null,
  ): Promise<UserPaymentModel[]> {
    return this.queryBus.execute(
      new GetUserPaymentsForGraphQLQuery(user.id, page ?? 1, pageSize ?? 6),
    );
  }
}
