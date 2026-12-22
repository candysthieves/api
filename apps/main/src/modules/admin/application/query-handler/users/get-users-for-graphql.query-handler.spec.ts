jest.mock('../../../../../infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class {},
}));
jest.mock('../../../../../generated/prisma/client.js', () => ({
  MediaStatus: { READY: 'READY', PROCESSING: 'PROCESSING' },
}));
jest.mock('@nestjs/graphql', () => {
  const noopDecorator = () => () => undefined;
  return {
    Resolver: noopDecorator,
    Query: noopDecorator,
    ResolveField: noopDecorator,
    Parent: noopDecorator,
    Args: noopDecorator,
    ObjectType: noopDecorator,
    Field: noopDecorator,
    registerEnumType: () => undefined,
    Int: 'Int',
    ID: 'ID',
  };
});

import { jest } from '@jest/globals';
import { QueryBus } from '@nestjs/cqrs';
import { PrismaService } from '../../../../../infrastructure/prisma/prisma.service.js';
import { User } from '../../../../../generated/prisma/client.js';
import { UsersQueryRepository } from '../../../../user-accounts/infrastructure/repositories/user-repositories/users.query.repository.js';
import {
  GetUsersForGraphQLQuery,
  GetUsersForGraphQLQueryHandler,
} from './get-users-for-graphql.query-handler.js';
import { UsersResolver } from '../../../api/resolvers/users.resolver.js';
import { UserLoadersService } from '../../loaders/user-loaders.service.js';
import {
  SortDirection,
  UserSortBy,
} from '../../../api/models/user-sort.enum.js';

describe('GraphQL users search by username', () => {
  describe('UsersQueryRepository.findUsers', () => {
    it.each([
      [UserSortBy.EMAIL, SortDirection.ASC, { email: 'asc' }],
      [UserSortBy.CREATED_AT, SortDirection.DESC, { createdAt: 'desc' }],
      [UserSortBy.USERNAME, SortDirection.ASC, { username: 'asc' }],
    ])(
      'sorts users by %s %s and ignores whitespace-only search',
      async (sortBy, sortDirection, expectedOrderBy) => {
        const findMany = jest.fn<() => Promise<User[]>>().mockResolvedValue([]);
        const count = jest.fn<() => Promise<number>>().mockResolvedValue(0);
        const repository = new UsersQueryRepository({
          user: { findMany, count },
          $transaction: (queries: [Promise<User[]>, Promise<number>]) =>
            Promise.all(queries),
        } as unknown as PrismaService);

        await repository.findUsers(1, 8, '   ', sortBy, sortDirection);

        expect(findMany).toHaveBeenCalledWith({
          where: {},
          skip: 0,
          take: 8,
          orderBy: [expectedOrderBy, { id: sortDirection }],
        });
        expect(count).toHaveBeenCalledWith({ where: {} });
      },
    );

    it.each([true, false, undefined])(
      'counts the same users it pages through when isBanned is %s',
      async (isBanned) => {
        const findMany = jest.fn<() => Promise<User[]>>().mockResolvedValue([]);
        const count = jest.fn<() => Promise<number>>().mockResolvedValue(11);
        const repository = new UsersQueryRepository({
          user: { findMany, count },
          $transaction: (queries: [Promise<User[]>, Promise<number>]) =>
            Promise.all(queries),
        } as unknown as PrismaService);
        const where = {
          username: { contains: 'alice', mode: 'insensitive' },
          ...(isBanned === undefined ? {} : { isBanned }),
        };

        await expect(
          repository.findUsers(
            2,
            5,
            '  alice  ',
            UserSortBy.CREATED_AT,
            SortDirection.DESC,
            isBanned,
          ),
        ).resolves.toEqual({ users: [], totalCount: 11 });
        expect(findMany).toHaveBeenCalledWith({
          where,
          skip: 5,
          take: 5,
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        });
        expect(count).toHaveBeenCalledWith({ where });
      },
    );
  });

  describe('GetUsersForGraphQLQueryHandler', () => {
    it('forwards page, pageSize, and search to repository and maps models', async () => {
      const createdAt = new Date('2026-01-01T00:00:00.000Z');
      const findUsers = jest
        .fn<UsersQueryRepository['findUsers']>()
        .mockResolvedValue({
          users: [
            {
              id: 1,
              username: 'alice_dev',
              email: 'alice@example.com',
              firstName: 'Alice',
              lastName: 'Dev',
              isBanned: false,
              isPavelDurov: false,
              createdAt,
            } as User,
          ],
          totalCount: 9,
        });

      const handler = new GetUsersForGraphQLQueryHandler({
        findUsers,
      } as unknown as UsersQueryRepository);

      const result = await handler.execute(
        new GetUsersForGraphQLQuery(1, 8, 'alice'),
      );

      expect(findUsers).toHaveBeenCalledWith(
        1,
        8,
        'alice',
        UserSortBy.CREATED_AT,
        SortDirection.DESC,
        undefined,
      );
      expect(result).toEqual({
        items: [
          {
            id: 1,
            username: 'alice_dev',
            email: 'alice@example.com',
            firstName: 'Alice',
            lastName: 'Dev',
            avatarUrl: null,
            avatarPreviewUrl: null,
            isBanned: false,
            isVerified: false,
            createdAt,
          },
        ],
        totalCount: 9,
        totalPages: 2,
        page: 1,
        pageSize: 8,
      });
    });

    it('maps avatar and avatarPreview to avatarUrl and avatarPreviewUrl when present', async () => {
      const createdAt = new Date('2026-01-01T00:00:00.000Z');
      const avatar = {
        fileId: '550e8400-e29b-41d4-a716-446655440001',
        url: 'https://example.com/avatar.webp',
        width: 900,
        height: 900,
      };
      const avatarPreview = {
        fileId: '550e8400-e29b-41d4-a716-446655440002',
        url: 'https://example.com/avatar-preview.webp',
        width: 300,
        height: 300,
      };
      const findUsers = jest
        .fn<UsersQueryRepository['findUsers']>()
        .mockResolvedValue({
          users: [
            {
              id: 2,
              username: 'bob_dev',
              email: 'bob@example.com',
              firstName: 'Bob',
              lastName: 'Dev',
              avatar,
              avatarPreview,
              isBanned: false,
              isPavelDurov: true,
              createdAt,
            } as User,
          ],
          totalCount: 1,
        });

      const handler = new GetUsersForGraphQLQueryHandler({
        findUsers,
      } as unknown as UsersQueryRepository);

      const result = await handler.execute(new GetUsersForGraphQLQuery(1, 8));

      expect(result.items[0].avatarUrl).toEqual(avatar);
      expect(result.items[0].avatarPreviewUrl).toEqual(avatarPreview);
    });
  });

  describe('UsersResolver.getUsers', () => {
    it('dispatches GetUsersForGraphQLQuery with searchByUsername argument', async () => {
      const execute = jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]);
      const resolver = new UsersResolver(
        { execute } as unknown as QueryBus,
        {} as UserLoadersService,
      );

      await resolver.getUsers(1, 5, 'bob');

      expect(execute).toHaveBeenCalledWith(
        new GetUsersForGraphQLQuery(1, 5, 'bob'),
      );
    });

    it('dispatches GetUsersForGraphQLQuery with sortBy and sortDirection arguments', async () => {
      const execute = jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]);
      const resolver = new UsersResolver(
        { execute } as unknown as QueryBus,
        {} as UserLoadersService,
      );

      await resolver.getUsers(1, 5, 'bob', UserSortBy.EMAIL, SortDirection.ASC);

      expect(execute).toHaveBeenCalledWith(
        new GetUsersForGraphQLQuery(
          1,
          5,
          'bob',
          UserSortBy.EMAIL,
          SortDirection.ASC,
        ),
      );
    });
  });
});
