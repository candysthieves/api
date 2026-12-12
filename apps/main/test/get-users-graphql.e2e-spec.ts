import { jest } from '@jest/globals';
import { CqrsModule } from '@nestjs/cqrs';
import { GraphQLModule } from '@nestjs/graphql';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { JwtAdapter } from '../src/core/adapters/jwt.adapter.js';
import { UsersResolver } from '../src/modules/admin/api/resolvers/users.resolver.js';
import { UserLoadersService } from '../src/modules/admin/application/loaders/user-loaders.service.js';
import { GetUserPaymentsForGraphQLQueryHandler } from '../src/modules/admin/application/query-handler/users/get-user-payments-for-graphql.query-handler.js';
import { GetUsersForGraphQLQueryHandler } from '../src/modules/admin/application/query-handler/users/get-users-for-graphql.query-handler.js';
import { AdminsRepository } from '../src/modules/admin/infrastructure/repositories/admin-repositories/admins.repository.js';
import { GetSubscriptionHistoryQueryHandler } from '../src/modules/payments/application/query-handler/get-subscription-history.query-handler.js';
import { PaymentsTcpService } from '../src/modules/payments/application/payments-tcp.service.js';
import { graphqlConfig } from '../src/setup/graphql.config.js';
import { UsersQueryRepository } from '../src/modules/user-accounts/infrastructure/repositories/user-repositories/users.query.repository.js';
import { PostsQueryRepository } from '../src/modules/user-accounts/infrastructure/repositories/post-repositories/posts.query.repository.js';
import type { GetSubscriptionHistoryContract } from '@libs/contracts';
import {
  GetUserForGraphQLQuery,
  GetUserForGraphQLQueryHandler,
} from '../src/modules/admin/application/query-handler/users/get-user-for-graphql.query-handler.js';
import type { User } from '../src/generated/prisma/client.js';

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
      isPavelDurov: true,
      createdAt: new Date('2026-01-01'),
    };

    jest
      .mocked(usersQueryRepository.findById!)
      .mockResolvedValue(mockUser as User);

    const result = await handler.execute(new GetUserForGraphQLQuery(1));

    expect(usersQueryRepository.findById).toHaveBeenCalledWith(1);
    expect(result).toEqual({
      id: 1,
      username: 'testuser',
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      isBanned: false,
      isVerified: true,
      createdAt: mockUser.createdAt,
    });
  });

  it('should return null when user is not found', async () => {
    jest.mocked(usersQueryRepository.findById!).mockResolvedValue(null);

    const result = await handler.execute(new GetUserForGraphQLQuery(999));

    expect(result).toBeNull();
  });
});

describe('GraphQL User payments and posts', () => {
  let app: NestExpressApplication;
  const getSubscriptionHistory =
    jest.fn<(params: GetSubscriptionHistoryContract) => Promise<unknown>>();
  const findPostPagesByUserIds =
    jest.fn<PostsQueryRepository['findPostPagesByUserIds']>();
  const findUsers = jest.fn<UsersQueryRepository['findUsers']>();
  const user = {
    id: 1,
    username: 'first',
    email: 'first@example.com',
    isBanned: false,
    isPavelDurov: false,
    createdAt: new Date('2026-01-01'),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        CqrsModule.forRoot(),
        GraphQLModule.forRoot({ ...graphqlConfig, autoSchemaFile: true }),
      ],
      providers: [
        UsersResolver,
        GetUserForGraphQLQueryHandler,
        GetUsersForGraphQLQueryHandler,
        GetUserPaymentsForGraphQLQueryHandler,
        GetSubscriptionHistoryQueryHandler,
        UserLoadersService,
        { provide: PostsQueryRepository, useValue: { findPostPagesByUserIds } },
        {
          provide: AdminsRepository,
          useValue: { findById: () => ({ id: 1 }) },
        },
        {
          provide: JwtAdapter,
          useValue: {
            verifyAccessToken: (token: string) => ({
              userId: 1,
              permissions: token.split(','),
            }),
          },
        },
        {
          provide: UsersQueryRepository,
          useValue: {
            findById: () => user,
            findUsers,
          },
        },
        { provide: PaymentsTcpService, useValue: { getSubscriptionHistory } },
      ],
    }).compile();
    app = module.createNestApplication<NestExpressApplication>();
    await app.init();
  });

  beforeEach(() => {
    getSubscriptionHistory
      .mockReset()
      .mockResolvedValue({ data: { items: [] } });
    findPostPagesByUserIds.mockReset().mockResolvedValue([]);
    findUsers.mockReset().mockResolvedValue({
      users: [user, { ...user, id: 2 }] as User[],
      totalCount: 2,
    });
  });

  afterAll(async () => {
    await app?.close();
  });

  function query(
    source: string,
    permissions = 'users:read,payments:read,posts:read',
  ) {
    return request(app.getHttpServer())
      .post('/graphql')
      .auth(permissions, { type: 'bearer' })
      .send({ query: source })
      .expect(200);
  }

  it.each([
    ['', 1, 8],
    ['(page: 3, pageSize: 2)', 3, 2],
  ])(
    'returns an empty page with arguments %s',
    async (args, page, pageSize) => {
      const { body } = await query(
        `{ user(id: 1) { payments${args} { id } } }`,
      );

      expect(body).toEqual({ data: { user: { payments: [] } } });
      expect(getSubscriptionHistory).toHaveBeenCalledWith({
        userId: '1',
        page,
        pageSize,
        sortDirection: 'desc',
      });
    },
  );

  it.each([
    ['users', 'page', '{ users(page: 0) { items { id } } }'],
    ['posts', 'pageSize', '{ user(id: 1) { posts(pageSize: -1) { id } } }'],
    ['payments', 'page', '{ user(id: 1) { payments(page: 0) { id } } }'],
    [
      'payments',
      'pageSize',
      '{ user(id: 1) { payments(pageSize: -1) { id } } }',
    ],
  ])('%s rejects %s below 1', async (_name, field, source) => {
    const { body } = await query(source);

    expect(body.errors[0].message).toBe(`${field} must be at least 1`);
    expect(findUsers).not.toHaveBeenCalled();
    expect(getSubscriptionHistory).not.toHaveBeenCalled();
    expect(findPostPagesByUserIds).not.toHaveBeenCalled();
  });

  it('returns the filtered page, verification flags, and full result totals', async () => {
    findUsers.mockResolvedValue({
      users: [user, { ...user, id: 2, isPavelDurov: true }] as User[],
      totalCount: 5,
    });
    const { body } = await query(`{
      users(page: 2, pageSize: 2, isBanned: false, searchByUsername: "first") {
        items { id isBanned isVerified }
        totalCount totalPages page pageSize
      }
      user(id: 1) { isVerified }
    }`);

    expect(body).toEqual({
      data: {
        users: {
          items: [
            { id: '1', isBanned: false, isVerified: false },
            { id: '2', isBanned: false, isVerified: true },
          ],
          totalCount: 5,
          totalPages: 3,
          page: 2,
          pageSize: 2,
        },
        user: { isVerified: false },
      },
    });
    expect(findUsers).toHaveBeenCalledWith(
      2,
      2,
      'first',
      'createdAt',
      'desc',
      false,
    );
  });

  it('returns zero pages when no users match the ban filter', async () => {
    findUsers.mockResolvedValue({ users: [], totalCount: 0 });
    const { body } = await query(`{
      users(isBanned: true) {
        items { id }
        totalCount totalPages page pageSize
      }
    }`);

    expect(body).toEqual({
      data: {
        users: {
          items: [],
          totalCount: 0,
          totalPages: 0,
          page: 1,
          pageSize: 8,
        },
      },
    });
    expect(findUsers).toHaveBeenCalledWith(
      1,
      8,
      undefined,
      'createdAt',
      'desc',
      true,
    );
  });

  it('requires users:read for the paginated query', async () => {
    const { body } = await query('{ users { items { id } } }', 'posts:read');

    expect(body.errors[0].path).toEqual(['users']);
    expect(findUsers).not.toHaveBeenCalled();
  });

  it.each([
    ['users', '{ users(page: null) { items { id } } }'],
    ['posts', '{ user(id: 1) { posts(pageSize: null) { id } } }'],
    ['payments', '{ user(id: 1) { payments(page: null) { id } } }'],
    ['payments', '{ user(id: 1) { payments(pageSize: null) { id } } }'],
  ])('%s rejects null pagination arguments', async (_name, source) => {
    const { body } = await request(app.getHttpServer())
      .post('/graphql')
      .auth('users:read,payments:read,posts:read', { type: 'bearer' })
      .send({ query: source })
      .expect(400);

    expect(body.errors[0].message).toContain('Int!');
    expect(getSubscriptionHistory).not.toHaveBeenCalled();
    expect(findPostPagesByUserIds).not.toHaveBeenCalled();
  });

  it.each([
    ['SUBSCRIPTION_TYPE', 'subscriptionType'],
    ['PRICE', 'price'],
    ['PAYMENT_SERVICE', 'paymentService'],
    ['PAYMENT_DATE', 'paymentDate'],
  ])('accepts payment sort key %s', async (argument, sortBy) => {
    const { body } = await query(
      `{ user(id: 1) { payments(sortBy: ${argument}, sortDirection: ASC) { id } } }`,
    );

    expect(body).toEqual({ data: { user: { payments: [] } } });
    expect(getSubscriptionHistory).toHaveBeenCalledWith(
      expect.objectContaining({ sortBy, sortDirection: 'asc' }),
    );
  });

  it('batches each post page across users and keeps aliases independent', async () => {
    findPostPagesByUserIds.mockImplementation(async (ids, page) =>
      ids.map((userId) => ({
        id: `${userId}-${page}`,
        description: 'post',
        images: [],
        preview: null,
        userId,
        createdAt: user.createdAt,
        updatedAt: user.createdAt,
      })),
    );
    const { body } = await query(`{
      users {
        items {
          id
          first: posts { id }
          second: posts(page: 2, pageSize: 1, sortBy: DESCRIPTION, sortDirection: ASC) { id }
        }
      }
    }`);

    expect(body).toEqual({
      data: {
        users: {
          items: ['1', '2'].map((id) => ({
            id,
            first: [{ id: `${id}-1` }],
            second: [{ id: `${id}-2` }],
          })),
        },
      },
    });
    expect(findPostPagesByUserIds).toHaveBeenCalledTimes(2);
    expect(findPostPagesByUserIds).toHaveBeenCalledWith(
      [1, 2],
      1,
      8,
      'createdAt',
      'desc',
    );
    expect(findPostPagesByUserIds).toHaveBeenCalledWith(
      [1, 2],
      2,
      1,
      'description',
      'asc',
    );
  });

  it('returns an empty page for posts sorted by user ID', async () => {
    const { body } = await query(
      '{ user(id: 1) { posts(page: 20, sortBy: USER_ID) { id } } }',
    );
    expect(body).toEqual({ data: { user: { posts: [] } } });
    expect(findPostPagesByUserIds).toHaveBeenCalledWith(
      [1],
      20,
      8,
      'userId',
      'desc',
    );
  });

  it('denies access to posts without posts:read', async () => {
    const { body } = await query(
      '{ user(id: 1) { posts { id } } }',
      'users:read',
    );

    expect(body.errors[0].path).toEqual(['user', 'posts']);
    expect(findPostPagesByUserIds).not.toHaveBeenCalled();
  });

  it('rejects an unknown sort key before loading posts', async () => {
    const { body } = await request(app.getHttpServer())
      .post('/graphql')
      .auth('users:read,posts:read', { type: 'bearer' })
      .send({ query: '{ user(id: 1) { posts(sortBy: PRICE) { id } } }' })
      .expect(400);

    expect(body.errors[0].message).toContain('PostSortBy');
    expect(findPostPagesByUserIds).not.toHaveBeenCalled();
  });

  it('loads each user’s own history and maps every payment status', async () => {
    const statuses = ['pending', 'succeeded', 'canceled', 'failed'];
    getSubscriptionHistory.mockImplementation(async ({ userId }) => ({
      data: {
        items: statuses.map((status) => ({
          id: `${userId}-${status}`,
          status,
          paymentDate: null,
          subscriptionEndDate: null,
        })),
      },
    }));

    const { body } = await query(
      '{ users { items { id payments { id status paymentDate subscriptionEndDate } } } }',
    );

    expect(body).toEqual({
      data: {
        users: {
          items: ['1', '2'].map((id) => ({
            id,
            payments: statuses.map((status) => ({
              id: `${id}-${status}`,
              status: status.toUpperCase(),
              paymentDate: null,
              subscriptionEndDate: null,
            })),
          })),
        },
      },
    });
  });

  it('denies access to payments without payments:read', async () => {
    const { body } = await query(
      '{ user(id: 1) { id payments { id } } }',
      'users:read',
    );

    expect(body.data).toEqual({ user: { id: '1', payments: null } });
    expect(body.errors[0].path).toEqual(['user', 'payments']);
    expect(getSubscriptionHistory).not.toHaveBeenCalled();
  });

  it('reports a history failure on the field and keeps the user data', async () => {
    getSubscriptionHistory.mockRejectedValueOnce(new Error('Unavailable'));

    const { body } = await query('{ user(id: 1) { id payments { id } } }');

    expect(body.data).toEqual({ user: { id: '1', payments: null } });
    expect(body.errors[0].path).toEqual(['user', 'payments']);
  });
});
