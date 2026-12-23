jest.mock('../../../../infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class {},
}));
jest.mock('../../../../generated/prisma/client.js', () => ({
  Prisma: { sql: () => '', join: () => '' },
}));

import { describe, expect, it, jest } from '@jest/globals';
import { UserLoadersService } from './user-loaders.service.js';
import { PostsQueryRepository } from '../../../user-accounts/infrastructure/repositories/post-repositories/posts.query.repository.js';
import { PostSortBy } from '../../api/models/post-sort.enum.js';
import { SortDirection } from '../../api/models/user-sort.enum.js';

describe('UserLoadersService', () => {
  it('returns paginated posts per user with totalCount and totalPages', async () => {
    const now = new Date('2026-01-01T00:00:00.000Z');
    const postsQueryRepository = {
      findPostPagesByUserIds: jest.fn(async () => [
        {
          id: 'post-1',
          description: 'Hello',
          images: [],
          preview: null,
          userId: 1,
          createdAt: now,
          updatedAt: now,
        },
      ]),
      countPostsByUserIds: jest.fn(
        async () =>
          new Map<number, number>([
            [1, 10],
            [2, 0],
          ]),
      ),
    } as unknown as PostsQueryRepository;

    const service = new UserLoadersService(postsQueryRepository);

    const [user1Page, user2Page] = await Promise.all([
      service.loadPosts(1, 2, 8, PostSortBy.CREATED_AT, SortDirection.DESC),
      service.loadPosts(2, 2, 8, PostSortBy.CREATED_AT, SortDirection.DESC),
    ]);

    expect(user1Page).toEqual({
      items: [
        expect.objectContaining({
          id: 'post-1',
          description: 'Hello',
          userId: 1,
        }),
      ],
      page: 2,
      pageSize: 8,
      totalCount: 10,
      totalPages: 2,
    });

    expect(user2Page).toEqual({
      items: [],
      page: 2,
      pageSize: 8,
      totalCount: 0,
      totalPages: 0,
    });
  });

  it('preserves totalCount and totalPages when requested page is empty', async () => {
    const postsQueryRepository = {
      findPostPagesByUserIds: jest.fn(async () => []),
      countPostsByUserIds: jest.fn(async () => new Map<number, number>([[1, 3]])),
    } as unknown as PostsQueryRepository;

    const service = new UserLoadersService(postsQueryRepository);

    const page = await service.loadPosts(
      1,
      5,
      8,
      PostSortBy.CREATED_AT,
      SortDirection.DESC,
    );

    expect(page).toEqual({
      items: [],
      page: 5,
      pageSize: 8,
      totalCount: 3,
      totalPages: 1,
    });
  });
});
