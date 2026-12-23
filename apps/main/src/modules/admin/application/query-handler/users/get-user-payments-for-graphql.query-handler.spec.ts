import { describe, expect, it, jest } from '@jest/globals';
import { QueryBus } from '@nestjs/cqrs';
import {
  GetUserPaymentsForGraphQLQuery,
  GetUserPaymentsForGraphQLQueryHandler,
} from './get-user-payments-for-graphql.query-handler.js';

describe('GetUserPaymentsForGraphQLQueryHandler', () => {
  it('returns paginated payments with totalCount and totalPages', async () => {
    const execute = jest.fn(async () => ({
      items: [
        {
          id: 'pay-1',
          subscriptionType: 'DAY',
          status: 'SUCCEEDED',
          amount: 10,
          currency: 'USD',
          paymentType: 'STRIPE',
          dateOfPayment: new Date('2026-01-01T00:00:00.000Z'),
          endDateOfSubscription: new Date('2026-01-02T00:00:00.000Z'),
        },
      ],
      page: 1,
      pageSize: 8,
      totalCount: 17,
    }));
    const queryBus = { execute } as unknown as QueryBus;
    const handler = new GetUserPaymentsForGraphQLQueryHandler(queryBus);

    const result = await handler.execute(
      new GetUserPaymentsForGraphQLQuery(42, 1, 8, { sortDirection: 'desc' }),
    );

    expect(result.page).toBe(1);
    expect(result.pageSize).toBe(8);
    expect(result.totalCount).toBe(17);
    expect(result.totalPages).toBe(3);
    expect(result.items).toHaveLength(1);
  });

  it('returns totalPages 0 when totalCount is 0', async () => {
    const execute = jest.fn(async () => ({
      items: [],
      page: 1,
      pageSize: 8,
      totalCount: 0,
    }));
    const queryBus = { execute } as unknown as QueryBus;
    const handler = new GetUserPaymentsForGraphQLQueryHandler(queryBus);

    const result = await handler.execute(
      new GetUserPaymentsForGraphQLQuery(42, 1, 8, { sortDirection: 'desc' }),
    );

    expect(result).toEqual({
      items: [],
      page: 1,
      pageSize: 8,
      totalCount: 0,
      totalPages: 0,
    });
  });
});
