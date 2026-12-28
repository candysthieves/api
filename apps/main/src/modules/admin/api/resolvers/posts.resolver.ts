import { Inject, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Args, Int, Resolver, Subscription } from '@nestjs/graphql';
import { PubSub } from 'graphql-subscriptions';
import { validatePagination } from '../../application/helpers/validate-pagination.helper.js';
import { AdminGuard } from '../guards/admin.guard.js';
import { PermissionsGuard } from '../guards/permissions.guard.js';
import { Permissions } from '../decorators/require-permissions.decorator.js';
import { PostModel } from '../models/post.model.js';
import { AdminPostsPageModel } from '../models/posts-page.model.js';
import { PostSortBy } from '../models/post-sort.enum.js';
import { SortDirection } from '../models/user-sort.enum.js';
import { GetPostsForGraphQLQuery } from '../../application/query-handler/posts/get-posts-for-graphql.query-handler.js';
import {
  POSTS_CHANGED_EVENT,
  POSTS_PUB_SUB,
} from '../../../../core/events/admin-posts-events.constants.js';

@Resolver(() => PostModel)
@UseGuards(AdminGuard, PermissionsGuard)
@Permissions('posts:read')
export class PostsResolver {
  constructor(
    private readonly queryBus: QueryBus,
    @Inject(POSTS_PUB_SUB) private readonly pubSub: PubSub,
  ) {}

  @Subscription(() => AdminPostsPageModel, { name: 'posts' })
  async *posts(
    @Args('page', { type: () => Int, defaultValue: 1 })
    page: number,
    @Args('pageSize', { type: () => Int, defaultValue: 8 })
    pageSize: number,
    @Args('searchByUsername', { type: () => String, nullable: true })
    searchByUsername?: string | null,
    @Args('sortBy', {
      type: () => PostSortBy,
      defaultValue: PostSortBy.CREATED_AT,
    })
    sortBy?: PostSortBy,
    @Args('sortDirection', {
      type: () => SortDirection,
      defaultValue: SortDirection.DESC,
    })
    sortDirection?: SortDirection,
  ): AsyncGenerator<{ posts: AdminPostsPageModel }> {
    validatePagination(page, pageSize);
    const query = new GetPostsForGraphQLQuery(
      page,
      pageSize,
      sortBy,
      sortDirection,
      searchByUsername?.trim() || undefined,
    );

    yield {
      posts: await this.queryBus.execute<
        GetPostsForGraphQLQuery,
        AdminPostsPageModel
      >(query),
    };

    const iterator = this.pubSub.asyncIterableIterator(POSTS_CHANGED_EVENT);
    try {
      while (true) {
        const { done } = await iterator.next();
        if (done) break;
        yield {
          posts: await this.queryBus.execute<
            GetPostsForGraphQLQuery,
            AdminPostsPageModel
          >(query),
        };
      }
    } finally {
      await iterator.return?.();
    }
  }
}
