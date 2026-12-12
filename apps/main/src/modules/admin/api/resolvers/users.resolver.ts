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
import { UsersPageModel } from '../models/users-page.model.js';
import { SortDirection, UserSortBy } from '../models/user-sort.enum.js';
import { PostModel } from '../models/post.model.js';
import { PostSortBy } from '../models/post-sort.enum.js';
import { UserPaymentSortBy } from '../models/user-payment-sort.enum.js';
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

  @Query(() => UsersPageModel, { name: 'users' })
  async getUsers(
    @Args('page', { type: () => Int, defaultValue: 1 })
    page: number,
    @Args('pageSize', { type: () => Int, defaultValue: 8 })
    pageSize: number,
    @Args('searchByUsername', { type: () => String, nullable: true })
    searchByUsername?: string | null,
    @Args('sortBy', {
      type: () => UserSortBy,
      nullable: true,
      defaultValue: UserSortBy.CREATED_AT,
    })
    sortBy?: UserSortBy | null,
    @Args('sortDirection', {
      type: () => SortDirection,
      nullable: true,
      defaultValue: SortDirection.DESC,
    })
    sortDirection?: SortDirection | null,
    @Args('isBanned', { type: () => Boolean, nullable: true })
    isBanned?: boolean | null,
  ): Promise<UsersPageModel> {
    return this.queryBus.execute(
      new GetUsersForGraphQLQuery(
        page,
        pageSize,
        searchByUsername ?? undefined,
        sortBy ?? UserSortBy.CREATED_AT,
        sortDirection ?? SortDirection.DESC,
        isBanned ?? undefined,
      ),
    );
  }

  @ResolveField(() => [PostModel])
  @Permissions('posts:read')
  async posts(
    @Parent() user: UserModel,
    @Args('page', { type: () => Int, defaultValue: 1 })
    page: number,
    @Args('pageSize', { type: () => Int, defaultValue: 8 })
    pageSize: number,
    @Args('sortBy', {
      type: () => PostSortBy,
      nullable: true,
      defaultValue: PostSortBy.CREATED_AT,
    })
    sortBy: PostSortBy | null,
    @Args('sortDirection', {
      type: () => SortDirection,
      nullable: true,
      defaultValue: SortDirection.DESC,
    })
    sortDirection: SortDirection | null,
  ): Promise<PostModel[]> {
    return this.userLoadersService.loadPosts(
      user.id,
      page,
      pageSize,
      sortBy ?? PostSortBy.CREATED_AT,
      sortDirection ?? SortDirection.DESC,
    );
  }

  @ResolveField(() => [UserPaymentModel], { nullable: 'itemsAndList' })
  @Permissions('payments:read')
  async payments(
    @Parent() user: UserModel,
    @Args('page', { type: () => Int, defaultValue: 1 })
    page: number,
    @Args('pageSize', { type: () => Int, defaultValue: 8 })
    pageSize: number,
    @Args('sortBy', { type: () => UserPaymentSortBy, nullable: true })
    sortBy: UserPaymentSortBy | null,
    @Args('sortDirection', {
      type: () => SortDirection,
      nullable: true,
      defaultValue: SortDirection.DESC,
    })
    sortDirection: SortDirection | null,
  ): Promise<UserPaymentModel[]> {
    return this.queryBus.execute(
      new GetUserPaymentsForGraphQLQuery(user.id, page, pageSize, {
        sortBy: sortBy ?? undefined,
        sortDirection: sortDirection ?? SortDirection.DESC,
      }),
    );
  }
}
