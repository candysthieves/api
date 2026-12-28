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

jest.mock(
  '../../../../user-accounts/infrastructure/repositories/post-repositories/posts.query.repository.js',
  () => ({
    PostsQueryRepository: class PostsQueryRepository {},
  }),
);

import { PostsQueryRepository } from '../../../../user-accounts/infrastructure/repositories/post-repositories/posts.query.repository.js';
import { PostSortBy } from '../../../api/models/post-sort.enum.js';
import { SortDirection } from '../../../api/models/user-sort.enum.js';
import {
  GetPostsForGraphQLQuery,
  GetPostsForGraphQLQueryHandler,
} from './get-posts-for-graphql.query-handler.js';

describe('GetPostsForGraphQLQueryHandler', () => {
  it('maps author data and avatar preview onto each admin post', async () => {
    const createdAt = new Date('2026-10-01T10:00:00.000Z');
    const updatedAt = new Date('2026-10-01T12:00:00.000Z');
    const avatarPreview = {
      fileId: 'avatar-1',
      url: 'https://cdn.example.com/avatar-1.jpg',
      width: 100,
      height: 100,
    };

    const postsQueryRepository = {
      findManyForGraphQL: jest.fn().mockResolvedValue({
        items: [
          {
            id: 'post-1',
            description: 'With avatar',
            images: [],
            preview: null,
            userId: 7,
            createdAt,
            updatedAt,
            user: {
              id: 7,
              username: 'alice',
              avatarPreview,
              isBanned: false,
            },
          },
          {
            id: 'post-2',
            description: 'Without avatar',
            images: [],
            preview: null,
            userId: 8,
            createdAt,
            updatedAt,
            user: {
              id: 8,
              username: 'bob',
              avatarPreview: null,
              isBanned: true,
            },
          },
        ],
        totalCount: 2,
      }),
    } as unknown as PostsQueryRepository;

    const handler = new GetPostsForGraphQLQueryHandler(postsQueryRepository);
    const result = await handler.execute(
      new GetPostsForGraphQLQuery(
        1,
        8,
        PostSortBy.CREATED_AT,
        SortDirection.DESC,
        undefined,
      ),
    );

    expect(result.items).toHaveLength(2);
    expect(result.items[0].user).toEqual({
      userId: '7',
      username: 'alice',
      avatarPreviewUrl: avatarPreview,
      isBanned: false,
    });
    expect(result.items[1].user).toEqual({
      userId: '8',
      username: 'bob',
      avatarPreviewUrl: null,
      isBanned: true,
    });
  });
});
