jest.mock('@nestjs/graphql', () => {
  const noopDecorator = () => () => undefined;
  return {
    Args: noopDecorator,
    Context: noopDecorator,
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

jest.mock('../guards/admin.guard.js', () => ({
  AdminGuard: class AdminGuard {},
}));
jest.mock('../guards/permissions.guard.js', () => ({
  PermissionsGuard: class PermissionsGuard {},
}));

import { QueryBus } from '@nestjs/cqrs';
import { PubSub } from 'graphql-subscriptions';
import { PAYMENTS_CHANGED_EVENT } from '../../../../core/events/admin-payments-events.constants.js';
import type { RequestWithAdmin } from '../../../../core/types/request-with-user.type.js';
import { GetAdminPaymentsQuery } from '../../application/query-handler/payments/get-admin-payments.query-handler.js';
import {
  AdminPaymentsPageModel,
  AdminPaymentSortBy,
} from '../models/admin-payments.model.js';
import { SortDirection } from '../models/user-sort.enum.js';
import { PaymentsResolver } from './payments.resolver.js';

describe('PaymentsResolver', () => {
  const createRequest = (expSeconds = Math.floor(Date.now() / 1000) + 3600) =>
    ({ admin: { exp: expSeconds } }) as RequestWithAdmin;

  const pageStub: AdminPaymentsPageModel = {
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: 8,
  };

  it('returns done immediately without querying or subscribing when skip is true', async () => {
    const queryBus = {
      execute: jest.fn().mockResolvedValue(pageStub),
    } as unknown as QueryBus;
    const pubSub = new PubSub();
    const iteratorSpy = jest.spyOn(pubSub, 'asyncIterableIterator');
    const resolver = new PaymentsResolver(queryBus, pubSub);

    const iterator = resolver.payments(
      createRequest(),
      1,
      8,
      undefined,
      AdminPaymentSortBy.DATE,
      SortDirection.DESC,
      true,
    );

    const result = await iterator.next();

    expect(result).toEqual({ done: true, value: undefined });
    expect(iteratorSpy).not.toHaveBeenCalled();
    expect(queryBus.execute).not.toHaveBeenCalled();
  });

  it('yields initial page, receives updates, and unsubscribes on return when skip is false', async () => {
    const queryBus = {
      execute: jest.fn().mockResolvedValue(pageStub),
    } as unknown as QueryBus;
    const pubSub = new PubSub();
    const resolver = new PaymentsResolver(queryBus, pubSub);

    const iterator = resolver.payments(
      createRequest(),
      1,
      8,
      undefined,
      AdminPaymentSortBy.DATE,
      SortDirection.DESC,
      false,
    );

    const first = await iterator.next();
    expect(first.done).toBe(false);
    expect(await first.value()).toEqual(pageStub);
    expect(queryBus.execute).toHaveBeenCalledWith(
      expect.any(GetAdminPaymentsQuery),
    );

    const secondPromise = iterator.next();
    await pubSub.publish(PAYMENTS_CHANGED_EVENT, {});
    const second = await secondPromise;
    expect(second.done).toBe(false);

    const returned = await iterator.return?.();
    expect(returned).toEqual({ done: true, value: undefined });
  });

  it('executes GetAdminPaymentsQuery with trimmed searchByUsername for paymentsQuery', async () => {
    const queryBus = {
      execute: jest.fn().mockResolvedValue(pageStub),
    } as unknown as QueryBus;
    const pubSub = new PubSub();
    const resolver = new PaymentsResolver(queryBus, pubSub);

    const result = await resolver.paymentsQuery(
      2,
      10,
      '  alice  ',
      AdminPaymentSortBy.AMOUNT,
      SortDirection.ASC,
    );

    expect(result).toEqual(pageStub);
    expect(queryBus.execute).toHaveBeenCalledWith(
      new GetAdminPaymentsQuery({
        page: 2,
        pageSize: 10,
        searchByUsername: 'alice',
        sortBy: AdminPaymentSortBy.AMOUNT,
        sortDirection: SortDirection.ASC,
      }),
    );
  });

  it('passes undefined searchByUsername when whitespace-only', async () => {
    const queryBus = {
      execute: jest.fn().mockResolvedValue(pageStub),
    } as unknown as QueryBus;
    const pubSub = new PubSub();
    const resolver = new PaymentsResolver(queryBus, pubSub);

    await resolver.paymentsQuery(
      1,
      8,
      '   ',
      AdminPaymentSortBy.DATE,
      SortDirection.DESC,
    );

    expect(queryBus.execute).toHaveBeenCalledWith(
      new GetAdminPaymentsQuery({
        page: 1,
        pageSize: 8,
        searchByUsername: undefined,
        sortBy: AdminPaymentSortBy.DATE,
        sortDirection: SortDirection.DESC,
      }),
    );
  });
});
