import { Inject, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Args, Int, Resolver, Subscription } from '@nestjs/graphql';
import { PubSub } from 'graphql-subscriptions';
import { AdminGuard } from '../guards/admin.guard.js';
import { PermissionsGuard } from '../guards/permissions.guard.js';
import { Permissions } from '../decorators/require-permissions.decorator.js';
import { PostModel } from '../models/post.model.js';
import { PostSortBy } from '../models/post-sort.enum.js';
import { SortDirection } from '../models/user-sort.enum.js';
import { GetPostsForGraphQLQuery } from '../../application/query-handler/posts/get-posts-for-graphql.query-handler.js';

export const POSTS_PUB_SUB = 'POSTS_PUB_SUB';
export const POSTS_CHANGED_EVENT = 'POSTS_CHANGED';

@Resolver(() => PostModel)
@UseGuards(AdminGuard, PermissionsGuard)
@Permissions('posts:read')
export class PostsResolver {
  constructor(
    private readonly queryBus: QueryBus,
    @Inject(POSTS_PUB_SUB) private readonly pubSub: PubSub,
  ) {}

  @Subscription(() => [PostModel], { name: 'posts' })
  async *posts(
    @Args('page', { type: () => Int, nullable: true, defaultValue: 1 })
    page?: number,
    @Args('pageSize', { type: () => Int, nullable: true, defaultValue: 8 })
    pageSize?: number,
    @Args('sortBy', {
      type: () => PostSortBy,
      nullable: true,
      defaultValue: PostSortBy.CREATED_AT,
    })
    sortBy?: PostSortBy,
    @Args('sortDirection', {
      type: () => SortDirection,
      nullable: true,
      defaultValue: SortDirection.DESC,
    })
    sortDirection?: SortDirection,
  ): AsyncGenerator<{ posts: PostModel[] }> {
    const query = new GetPostsForGraphQLQuery(
      page,
      pageSize,
      sortBy,
      sortDirection,
    );

    const initialPosts = await this.queryBus.execute<
      GetPostsForGraphQLQuery,
      PostModel[]
    >(query);
    yield { posts: initialPosts };

    const iterator = this.pubSub.asyncIterableIterator(POSTS_CHANGED_EVENT);
    try {
      while (true) {
        const { done } = await iterator.next();
        if (done) {
          break;
        }
        const updatedPosts = await this.queryBus.execute<
          GetPostsForGraphQLQuery,
          PostModel[]
        >(query);
        yield { posts: updatedPosts };
      }
    } finally {
      await iterator.return?.();
    }
  }
}
