import { jest } from '@jest/globals';
import { CqrsModule } from '@nestjs/cqrs';
import {
  GraphQLModule,
  GraphQLSchemaHost,
  Query,
  Resolver,
} from '@nestjs/graphql';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { PubSub } from 'graphql-subscriptions';
import { createClient } from 'graphql-ws';
import { buildSchema, printType } from 'graphql';
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import type { AdminPaymentsPageContract } from '@libs/contracts';
import { JwtAdapter } from '../src/core/adapters/jwt.adapter.js';
import {
  PAYMENTS_CHANGED_EVENT,
  PAYMENTS_PUB_SUB,
} from '../src/core/events/admin-payments-events.constants.js';
import { DomainExceptionFilter } from '../src/core/exceptions/domain-exception.filter.js';
import { PaymentsResolver } from '../src/modules/admin/api/resolvers/payments.resolver.js';
import { GetAdminPaymentsQueryHandler } from '../src/modules/admin/application/query-handler/payments/get-admin-payments.query-handler.js';
import { AdminsRepository } from '../src/modules/admin/infrastructure/repositories/admin-repositories/admins.repository.js';
import { PaymentsTcpService } from '../src/modules/payments/application/payments-tcp.service.js';
import { UsersQueryRepository } from '../src/modules/user-accounts/infrastructure/repositories/user-repositories/users.query.repository.js';
import { graphqlConfig } from '../src/setup/graphql.config.js';

@Resolver()
class QueryRoot {
  @Query(() => Boolean)
  ready(): boolean {
    return true;
  }
}

const payment: AdminPaymentsPageContract['items'][number] = {
  id: 'p1',
  userId: '42',
  username: 'Ana',
  date: '2026-12-10T12:00:00.000Z',
  paymentDate: null,
  subscriptionEndDate: null,
  price: 2500,
  currency: 'USD',
  subscriptionName: 'Monthly',
  subscriptionType: 'MONTHLY',
  paymentService: 'STRIPE',
  status: 'pending',
};

describe('Admin payments GraphQL subscription', () => {
  let app: NestExpressApplication;
  let url: string;
  let expiresAt: number;
  const pubSub = new PubSub();
  const getAdminPayments = jest.fn<PaymentsTcpService['getAdminPayments']>();
  const findAvatarPreviewsByIds =
    jest.fn<UsersQueryRepository['findAvatarPreviewsByIds']>();

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        CqrsModule.forRoot(),
        GraphQLModule.forRoot({ ...graphqlConfig, autoSchemaFile: true }),
      ],
      providers: [
        QueryRoot,
        PaymentsResolver,
        GetAdminPaymentsQueryHandler,
        { provide: PAYMENTS_PUB_SUB, useValue: pubSub },
        { provide: PaymentsTcpService, useValue: { getAdminPayments } },
        {
          provide: UsersQueryRepository,
          useValue: { findAvatarPreviewsByIds },
        },
        {
          provide: JwtAdapter,
          useValue: {
            verifyAccessToken: (token: string) => ({
              userId: token === 'user' ? 2 : 1,
              permissions: token === 'admin' ? ['payments:read'] : [],
              exp: expiresAt,
            }),
          },
        },
        {
          provide: AdminsRepository,
          useValue: { findById: (id: number) => (id === 1 ? { id } : null) },
        },
      ],
    }).compile();

    app = module.createNestApplication<NestExpressApplication>({
      logger: false,
    });
    app.useGlobalFilters(new DomainExceptionFilter());
    await app.listen(0, '127.0.0.1');
    const { port } = app.getHttpServer().address() as AddressInfo;
    url = `ws://127.0.0.1:${port}/graphql`;
  });

  beforeEach(() => {
    findAvatarPreviewsByIds.mockReset().mockResolvedValue([]);
    expiresAt = Math.floor(Date.now() / 1000) + 60;
    getAdminPayments.mockReset().mockImplementation((options) =>
      Promise.resolve({
        data: {
          items: [payment],
          totalCount: 1,
          page: options.page,
          pageSize: options.pageSize,
        },
        error: null,
      }),
    );
  });

  afterAll(async () => {
    await app?.close();
  });

  function subscribe(token?: string, args = '') {
    const client = createClient({
      url,
      retryAttempts: 0,
      connectionParams: token ? { authorization: `Bearer ${token}` } : {},
    });
    const stream = client.iterate({
      query: `subscription {
        payments${args} {
          items {
            id status paymentService
            user {
              userId
              username
              avatarPreviewUrl { fileId url width height }
            }
          }
          totalCount page pageSize
        }
      }`,
    });
    async function readNext() {
      const result = await stream.next();
      expect(result.done).toBe(false);
      return result.done ? undefined : result.value;
    }
    return { client, stream, readNext };
  }

  it('matches the checked-in GraphQL schema', () => {
    const { schema } = app.get(GraphQLSchemaHost);
    const checkedIn = buildSchema(
      readFileSync(new URL('../schema.gql', import.meta.url), 'utf8'),
    );
    for (const name of [
      'AdminPayment',
      'AdminPaymentUser',
      'AdminPaymentSortBy',
      'AdminPaymentsPage',
    ]) {
      expect(printType(schema.getType(name)!)).toBe(
        printType(checkedIn.getType(name)!),
      );
    }
    const paymentsField = (source: typeof schema) =>
      printType(source.getSubscriptionType()!)
        .split('\n')
        .find((line) => line.trimStart().startsWith('payments('));
    expect(paymentsField(schema)).toBe(paymentsField(checkedIn));
  });

  it('matches previews by user ID and keeps payments without a preview', async () => {
    const preview = {
      fileId: 'preview-42',
      url: 'https://example.com/42.webp',
      width: 80,
      height: 80,
    };
    findAvatarPreviewsByIds.mockResolvedValue([
      { id: 43, avatarPreview: null },
      { id: 42, avatarPreview: preview },
    ]);
    getAdminPayments.mockResolvedValueOnce({
      data: {
        items: [
          payment,
          { ...payment, id: 'p2', userId: '43' },
          { ...payment, id: 'p3', userId: '44' },
          { ...payment, id: 'p4' },
        ],
        totalCount: 4,
        page: 1,
        pageSize: 8,
      },
      error: null,
    });
    const { client, stream, readNext } = subscribe('admin');
    try {
      expect((await readNext())?.data?.payments).toMatchObject({
        items: [
          { id: 'p1', user: { userId: '42', avatarPreviewUrl: preview } },
          { id: 'p2', user: { userId: '43', avatarPreviewUrl: null } },
          { id: 'p3', user: { userId: '44', avatarPreviewUrl: null } },
          { id: 'p4', user: { userId: '42', avatarPreviewUrl: preview } },
        ],
      });
      expect(findAvatarPreviewsByIds).toHaveBeenCalledTimes(1);
      expect(findAvatarPreviewsByIds).toHaveBeenCalledWith([42, 43, 44]);
    } finally {
      await stream.return?.();
      await client.dispose();
    }
  });

  it('returns the default page and catches a change during the first read', async () => {
    getAdminPayments.mockImplementationOnce(async () => {
      await pubSub.publish(PAYMENTS_CHANGED_EVENT, {});
      return {
        data: { items: [], totalCount: 0, page: 1, pageSize: 8 },
        error: null,
      };
    });
    const { client, stream, readNext } = subscribe('admin');
    try {
      const initial = await readNext();
      expect(initial?.data?.payments).toEqual({
        items: [],
        totalCount: 0,
        page: 1,
        pageSize: 8,
      });
      const updated = await readNext();
      expect(updated?.data?.payments).toMatchObject({
        items: [
          {
            id: 'p1',
            user: { userId: '42', username: 'Ana', avatarPreviewUrl: null },
            status: 'PENDING',
            paymentService: 'STRIPE',
          },
        ],
        totalCount: 1,
      });
      expect(getAdminPayments).toHaveBeenCalledTimes(2);
      expect(getAdminPayments).toHaveBeenLastCalledWith({
        page: 1,
        pageSize: 8,
        sortBy: 'date',
        sortDirection: 'desc',
      });
    } finally {
      await stream.return?.();
      await client.dispose();
    }
  });

  it('keeps the search, page and sort arguments when a payment changes', async () => {
    const { client, stream, readNext } = subscribe(
      'admin',
      '(page: 2, pageSize: 3, searchByUsername: " an ", sortBy: PAYMENT_METHOD, sortDirection: ASC)',
    );
    try {
      const initial = await readNext();
      expect(initial?.data?.payments).toMatchObject({
        page: 2,
        pageSize: 3,
      });
      getAdminPayments.mockResolvedValueOnce({
        data: {
          items: [{ ...payment, status: 'succeeded' }],
          totalCount: 2,
          page: 2,
          pageSize: 3,
        },
        error: null,
      });
      await pubSub.publish(PAYMENTS_CHANGED_EVENT, {});
      const updated = await readNext();
      expect(updated?.data?.payments).toMatchObject({
        items: [{ status: 'SUCCEEDED' }],
        totalCount: 2,
      });
      expect(getAdminPayments).toHaveBeenLastCalledWith({
        page: 2,
        pageSize: 3,
        searchByUsername: 'an',
        sortBy: 'paymentMethod',
        sortDirection: 'asc',
      });
    } finally {
      await stream.return?.();
      await client.dispose();
    }
  });

  it.each([
    [undefined, { message: 'Session not found' }],
    ['user', { message: 'Admin not found' }],
    [
      'moderator',
      { message: 'Insufficient permissions', extensions: { code: 99 } },
    ],
  ])(
    'rejects a connection authenticated as %s',
    async (token, expectedError) => {
      const { client, readNext } = subscribe(token);
      try {
        const result = await readNext();
        expect(result?.errors).toMatchObject([expectedError]);
        expect(getAdminPayments).not.toHaveBeenCalled();
      } finally {
        await client.dispose();
      }
    },
  );

  it('rejects page 0 before reading payments', async () => {
    const { client, readNext } = subscribe('admin', '(page: 0)');
    try {
      const result = await readNext();
      expect(result?.errors).toMatchObject([
        { message: 'page must be at least 1' },
      ]);
      expect(getAdminPayments).not.toHaveBeenCalled();
    } finally {
      await client.dispose();
    }
  });

  it('reports a timeout and resumes when payments become available', async () => {
    getAdminPayments.mockRejectedValueOnce(new Error('timed out'));
    const { client, stream, readNext } = subscribe('admin');
    try {
      const failure = await readNext();
      expect(failure?.errors).toMatchObject([{ message: 'timed out' }]);
      await pubSub.publish(PAYMENTS_CHANGED_EVENT, {});
      expect((await readNext())?.data?.payments).toMatchObject({
        totalCount: 1,
      });
    } finally {
      await stream.return?.();
      await client.dispose();
    }
  });

  it('ends the subscription on the next change after the admin token expires', async () => {
    expiresAt = Date.now() / 1000 + 1;
    const { client, stream } = subscribe('admin');
    try {
      expect((await stream.next()).done).toBe(false);
      await new Promise((resolve) =>
        setTimeout(resolve, Math.max(0, expiresAt * 1000 - Date.now()) + 1),
      );
      await pubSub.publish(PAYMENTS_CHANGED_EVENT, {});
      expect((await stream.next()).done).toBe(true);
      expect(getAdminPayments).toHaveBeenCalledTimes(1);
    } finally {
      await client.dispose();
    }
  });

  it('reads the current page after the client reconnects', async () => {
    const first = subscribe('admin');
    try {
      expect((await first.readNext())?.data?.payments).toMatchObject({
        totalCount: 1,
      });
    } finally {
      await first.stream.return?.();
      await first.client.dispose();
    }

    getAdminPayments.mockResolvedValue({
      data: { items: [], totalCount: 0, page: 1, pageSize: 8 },
      error: null,
    });

    const second = subscribe('admin');
    try {
      expect((await second.readNext())?.data?.payments).toMatchObject({
        items: [],
        totalCount: 0,
      });
      expect(getAdminPayments).toHaveBeenCalledTimes(2);
    } finally {
      await second.stream.return?.();
      await second.client.dispose();
    }
  });
});
