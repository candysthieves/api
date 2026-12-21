jest.mock('kysely', () => ({
  sql: Object.assign(
    (strings: TemplateStringsArray, ...values: unknown[]) => ({
      strings,
      values,
      as: (alias: string) => ({ alias, strings, values }),
    }),
    {
      ref: (name: string) => ({ ref: name }),
    },
  ),
}));

import type { Kysely } from 'kysely';
import type { PaymentDatabase } from '../../../../../database/types/payment-database.type.js';
import { PaymentsQueryRepository } from './payments.query.repository.js';

function createDbMock(items: unknown[] = [], totalCount: number | string = 0) {
  const whereCalls: unknown[][] = [];

  const queryBuilder = {
    innerJoin: jest.fn().mockReturnThis(),
    where: jest.fn((...args: unknown[]) => {
      whereCalls.push(args);
      return queryBuilder;
    }),
    select: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    offset: jest.fn().mockReturnThis(),
    execute: jest.fn().mockResolvedValue(items),
    executeTakeFirstOrThrow: jest.fn().mockResolvedValue({ totalCount }),
  };

  const db = {
    selectFrom: jest.fn().mockReturnValue(queryBuilder),
  } as unknown as Kysely<PaymentDatabase>;

  return { db, queryBuilder, whereCalls };
}

describe('PaymentsQueryRepository', () => {
  it('filters admin payments by succeeded status', async () => {
    const { db, whereCalls } = createDbMock([], 0);
    const repository = new PaymentsQueryRepository(db);

    const result = await repository.findAdminPayments({
      page: 1,
      pageSize: 8,
      sortBy: 'date',
      sortDirection: 'desc',
    });

    expect(result).toEqual({ items: [], totalCount: 0 });
    expect(whereCalls).toContainEqual(['payments.status', '=', 'succeeded']);
  });

  it('keeps succeeded status filter when searching admin payments by username', async () => {
    const { db, whereCalls } = createDbMock([], 0);
    const repository = new PaymentsQueryRepository(db);

    await repository.findAdminPayments({
      page: 2,
      pageSize: 10,
      searchByUsername: 'alice',
      sortBy: 'username',
      sortDirection: 'asc',
    });

    expect(whereCalls).toContainEqual(['payments.status', '=', 'succeeded']);
    expect(whereCalls.length).toBe(2);
  });

  it('does not add succeeded status filter to user payment history', async () => {
    const { db, whereCalls } = createDbMock([], 0);
    const repository = new PaymentsQueryRepository(db);

    await repository.findHistory('user-1', 1, 8);

    expect(whereCalls).toEqual([['payments.userId', '=', 'user-1']]);
  });
});
