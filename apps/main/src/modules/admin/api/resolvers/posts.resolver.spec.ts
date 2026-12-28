jest.mock('@nestjs/graphql', () => {
  const noopDecorator = () => () => undefined;
  return {
    Args: noopDecorator,
    Field: noopDecorator,
    ID: Symbol('ID'),
    Int: Symbol('Int'),
    ObjectType: noopDecorator,
    Query: noopDecorator,
    Resolver: noopDecorator,
    Subscription: noopDecorator,
    registerEnumType: jest.fn(),
  };
});

jest.mock('../guards/admin.guard.js', () => ({
  AdminGuard: class AdminGuard {},
}));
jest.mock('../guards/permissions.guard.js', () => ({
  PermissionsGuard: class PermissionsGuard {},
}));
jest.mock(
  '../../../user-accounts/infrastructure/repositories/post-repositories/posts.query.repository.js',
  () => ({
    PostsQueryRepository: class PostsQueryRepository {},
  }),
);

import { QueryBus } from '@nestjs/cqrs';
import { PubSub } from 'graphql-subscriptions';
import { GetPostsForGraphQLQuery } from '../../application/query-handler/posts/get-posts-for-graphql.query-handler.js';
import { PostSortBy } from '../models/post-sort.enum.js';
import { PostsPageModel } from '../models/posts-page.model.js';
import { SortDirection } from '../models/user-sort.enum.js';
import { PostsResolver } from './posts.resolver.js';
import { POSTS_CHANGED_EVENT } from '../../../../core/events/admin-posts-events.constants.js';

describe('PostsResolver', () => {
  const pageStub: PostsPageModel = {
    items: [],
    totalCount: 0,
    totalPages: 0,
    page: 1,
    pageSize: 8,
  };

  it('yields initial page, receives updates, and unsubscribes on return', async () => {
    const queryBus = {
      execute: jest.fn().mockResolvedValue(pageStub),
    } as unknown as QueryBus;
    const pubSub = new PubSub();
    const resolver = new PostsResolver(queryBus, pubSub);

    const iterator = resolver.posts(
      1,
      8,
      undefined,
      PostSortBy.CREATED_AT,
      SortDirection.DESC,
    );

    const first = await iterator.next();
    expect(first).toEqual({ done: false, value: { posts: pageStub } });
    expect(queryBus.execute).toHaveBeenCalledWith(
      new GetPostsForGraphQLQuery(
        1,
        8,
        PostSortBy.CREATED_AT,
        SortDirection.DESC,
        undefined,
      ),
    );

    const secondPromise = iterator.next();
    await pubSub.publish(POSTS_CHANGED_EVENT, {});
    const second = await secondPromise;
    expect(second).toEqual({ done: false, value: { posts: pageStub } });

    const returned = await iterator.return?.();
    expect(returned).toEqual({ done: true, value: undefined });
  });

  it('trims searchByUsername when passing to GetPostsForGraphQLQuery', async () => {
    const queryBus = {
      execute: jest.fn().mockResolvedValue(pageStub),
    } as unknown as QueryBus;
    const pubSub = new PubSub();
    const resolver = new PostsResolver(queryBus, pubSub);

    const iterator = resolver.posts(
      2,
      10,
      '  alice  ',
      PostSortBy.DESCRIPTION,
      SortDirection.ASC,
    );

    await iterator.next();
    expect(queryBus.execute).toHaveBeenCalledWith(
      new GetPostsForGraphQLQuery(
        2,
        10,
        PostSortBy.DESCRIPTION,
        SortDirection.ASC,
        'alice',
      ),
    );

    await iterator.return?.();
  });

  it('passes undefined searchByUsername when whitespace-only', async () => {
    const queryBus = {
      execute: jest.fn().mockResolvedValue(pageStub),
    } as unknown as QueryBus;
    const pubSub = new PubSub();
    const resolver = new PostsResolver(queryBus, pubSub);

    const iterator = resolver.posts(
      1,
      8,
      '   ',
      PostSortBy.CREATED_AT,
      SortDirection.DESC,
    );

    await iterator.next();
    expect(queryBus.execute).toHaveBeenCalledWith(
      new GetPostsForGraphQLQuery(
        1,
        8,
        PostSortBy.CREATED_AT,
        SortDirection.DESC,
        undefined,
      ),
    );

    await iterator.return?.();
  });
});
