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
import { SortDirection, UserSortBy } from '../../../api/models/user-sort.enum.js';

describe('GraphQL users search by username', () => {
  describe('UsersQueryRepository.findMany', () => {
    it('filters users by trimmed case-insensitive username substring', async () => {
      const findMany = jest.fn<() => Promise<User[]>>().mockResolvedValue([]);
      const repository = new UsersQueryRepository({
        user: { findMany },
      } as unknown as PrismaService);

      await repository.findMany(2, 10, '  alice  ');

      expect(findMany).toHaveBeenCalledWith({
        where: {
          username: {
            contains: 'alice',
            mode: 'insensitive',
          },
        },
        skip: 10,
        take: 10,
        orderBy: { createdAt: 'desc' },
      });
    });

    it('omits username filter when search is undefined or whitespace', async () => {
      const findMany = jest.fn<() => Promise<User[]>>().mockResolvedValue([]);
      const repository = new UsersQueryRepository({
        user: { findMany },
      } as unknown as PrismaService);

      await repository.findMany(0, 0, '   ');

      expect(findMany).toHaveBeenCalledWith({
        where: undefined,
        skip: 0,
        take: 1,
        orderBy: { createdAt: 'desc' },
      });
    });

    it.each([
      [UserSortBy.EMAIL, SortDirection.ASC, { email: 'asc' }],
      [UserSortBy.CREATED_AT, SortDirection.DESC, { createdAt: 'desc' }],
      [UserSortBy.USERNAME, SortDirection.ASC, { username: 'asc' }],
    ])(
      'sorts users by %s %s',
      async (sortBy, sortDirection, expectedOrderBy) => {
        const findMany = jest.fn<() => Promise<User[]>>().mockResolvedValue([]);
        const repository = new UsersQueryRepository({
          user: { findMany },
        } as unknown as PrismaService);

        await repository.findMany(1, 8, undefined, sortBy, sortDirection);

        expect(findMany).toHaveBeenCalledWith({
          where: undefined,
          skip: 0,
          take: 8,
          orderBy: expectedOrderBy,
        });
      },
    );
  });

  describe('GetUsersForGraphQLQueryHandler', () => {
    it('forwards page, pageSize, and search to repository and maps models', async () => {
      const createdAt = new Date('2026-01-01T00:00:00.000Z');
      const findMany = jest.fn<() => Promise<User[]>>().mockResolvedValue([
        {
          id: 1,
          username: 'alice_dev',
          email: 'alice@example.com',
          firstName: 'Alice',
          lastName: 'Dev',
          isBanned: false,
          createdAt,
        } as User,
      ]);

      const handler = new GetUsersForGraphQLQueryHandler({
        findMany,
      } as unknown as UsersQueryRepository);

      const result = await handler.execute(
        new GetUsersForGraphQLQuery(1, 8, 'alice'),
      );

      expect(findMany).toHaveBeenCalledWith(
        1,
        8,
        'alice',
        UserSortBy.CREATED_AT,
        SortDirection.DESC,
      );
      expect(result).toEqual([
        {
          id: 1,
          username: 'alice_dev',
          email: 'alice@example.com',
          firstName: 'Alice',
          lastName: 'Dev',
          isBanned: false,
          createdAt,
        },
      ]);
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

      await resolver.getUsers(
        1,
        5,
        'bob',
        UserSortBy.EMAIL,
        SortDirection.ASC,
      );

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
