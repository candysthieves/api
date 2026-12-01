import { jest } from '@jest/globals';
import { UsersQueryRepository } from '../src/modules/user-accounts/infrastructure/repositories/user-repositories/users.query.repository.js';
import {
  GetUserForGraphQLQuery,
  GetUserForGraphQLQueryHandler,
} from '../src/modules/user-accounts/application/query-handler/users/get-user-for-graphql.query-handler.js';
import { User } from '../src/generated/prisma/client.js';

describe('GetUserForGraphQLQueryHandler', () => {
  let handler: GetUserForGraphQLQueryHandler;
  let usersQueryRepository: Partial<UsersQueryRepository>;

  beforeEach(() => {
    usersQueryRepository = {
      findById: jest.fn(),
    };
    handler = new GetUserForGraphQLQueryHandler(
      usersQueryRepository as UsersQueryRepository,
    );
  });

  it('should return mapped user model when user is found', async () => {
    const mockUser: Partial<User> = {
      id: 1,
      username: 'testuser',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      isBanned: false,
      createdAt: new Date('2026-01-01'),
    };

    (usersQueryRepository.findById as jest.Mock).mockResolvedValue(mockUser);

    const result = await handler.execute(new GetUserForGraphQLQuery(1));

    expect(usersQueryRepository.findById).toHaveBeenCalledWith(1);
    expect(result).toEqual({
      id: 1,
      username: 'testuser',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      isBanned: false,
      createdAt: mockUser.createdAt,
    });
  });

  it('should return null when user is not found', async () => {
    (usersQueryRepository.findById as jest.Mock).mockResolvedValue(null);

    const result = await handler.execute(new GetUserForGraphQLQuery(999));

    expect(result).toBeNull();
  });
});
