jest.mock(
  '../../../infrastructure/repositories/user-repositories/users.query.repository.js',
  () => ({
    UsersQueryRepository: class UsersQueryRepository {},
  }),
);

jest.mock(
  '../../../infrastructure/repositories/post-repositories/posts.query.repository.js',
  () => ({
    PostsQueryRepository: class PostsQueryRepository {},
  }),
);

import {
  GetUserProfileQuery,
  GetUserProfileQueryHandler,
} from './get-user-profile-query-handler.js';
import type { UsersQueryRepository } from '../../../infrastructure/repositories/user-repositories/users.query.repository.js';
import type { PostsQueryRepository } from '../../../infrastructure/repositories/post-repositories/posts.query.repository.js';
import { UserViewerStatus } from '../../../../../core/enums/user-viewer-status.enum.js';

describe('GetUserProfileQueryHandler', () => {
  const createHandler = (
    user: Record<string, unknown>,
    postsCount = 3,
  ) => {
    const usersQueryRepository = {
      findByIdWithBanReasonOrNotFound: jest.fn().mockResolvedValue(user),
    } as unknown as UsersQueryRepository;

    const postsQueryRepository = {
      countPostsByUserId: jest.fn().mockResolvedValue(postsCount),
    } as unknown as PostsQueryRepository;

    const handler = new GetUserProfileQueryHandler(
      usersQueryRepository,
      postsQueryRepository,
    );

    return { handler, usersQueryRepository, postsQueryRepository };
  };

  const baseUser = {
    id: 42,
    username: 'john_doe',
    aboutMe: 'Bio',
    avatar: null,
    avatarPreview: null,
    isPavelDurov: false,
    isBanned: false,
    banReason: null,
  };

  it('returns isVerified, isBanned and null banReason for active user', async () => {
    const { handler, usersQueryRepository } = createHandler({
      ...baseUser,
      isPavelDurov: true,
      banReason: { name: 'Stale reason' },
    });

    const result = await handler.execute(new GetUserProfileQuery(42, 42));

    expect(
      usersQueryRepository.findByIdWithBanReasonOrNotFound,
    ).toHaveBeenCalledWith(42);
    expect(result).toEqual({
      id: '42',
      username: 'john_doe',
      description: 'Bio',
      avatarUrl: null,
      avatarPreviewUrl: null,
      followersCount: 0,
      followingCount: 0,
      publicationsCount: 3,
      viewerStatus: UserViewerStatus.OWNER,
      isVerified: true,
      isBanned: false,
      banReason: null,
    });
  });

  it('returns isBanned true and banReason name for banned user', async () => {
    const { handler } = createHandler({
      ...baseUser,
      isBanned: true,
      banReason: { name: 'Spam' },
    });

    const result = await handler.execute(new GetUserProfileQuery(42, 7));

    expect(result.viewerStatus).toBe(UserViewerStatus.USER);
    expect(result.isVerified).toBe(false);
    expect(result.isBanned).toBe(true);
    expect(result.banReason).toBe('Spam');
  });
});
