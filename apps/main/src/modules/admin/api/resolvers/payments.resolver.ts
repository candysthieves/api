import { Inject, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Args, Context, Int, Query, Resolver, Subscription } from '@nestjs/graphql';
import { PubSub } from 'graphql-subscriptions';
import {
  PAYMENTS_CHANGED_EVENT,
  PAYMENTS_PUB_SUB,
} from '../../../../core/events/admin-payments-events.constants.js';
import type { RequestWithAdmin } from '../../../../core/types/request-with-user.type.js';
import { validatePagination } from '../../application/helpers/validate-pagination.helper.js';
import { GetAdminPaymentsQuery } from '../../application/query-handler/payments/get-admin-payments.query-handler.js';
import { Permissions } from '../decorators/require-permissions.decorator.js';
import { AdminGuard } from '../guards/admin.guard.js';
import { PermissionsGuard } from '../guards/permissions.guard.js';
import {
  AdminPaymentsPageModel,
  AdminPaymentSortBy,
} from '../models/admin-payments.model.js';
import { SortDirection } from '../models/user-sort.enum.js';

type LoadPaymentsPage = () => Promise<AdminPaymentsPageModel>;

@Resolver()
@UseGuards(AdminGuard, PermissionsGuard)
@Permissions('payments:read')
export class PaymentsResolver {
  constructor(
    private readonly queryBus: QueryBus,
    @Inject(PAYMENTS_PUB_SUB) private readonly pubSub: PubSub,
  ) {}

  @Query(() => AdminPaymentsPageModel, { name: 'payments' })
  paymentsQuery(
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('pageSize', { type: () => Int, defaultValue: 8 }) pageSize: number,
    @Args('searchByUsername', { type: () => String, nullable: true })
    searchByUsername: string | null | undefined,
    @Args('sortBy', {
      type: () => AdminPaymentSortBy,
      defaultValue: AdminPaymentSortBy.DATE,
    })
    sortBy: AdminPaymentSortBy,
    @Args('sortDirection', {
      type: () => SortDirection,
      defaultValue: SortDirection.DESC,
    })
    sortDirection: SortDirection,
  ): Promise<AdminPaymentsPageModel> {
    validatePagination(page, pageSize);
    const query = new GetAdminPaymentsQuery({
      page,
      pageSize,
      searchByUsername: searchByUsername?.trim() || undefined,
      sortBy,
      sortDirection,
    });

    return this.queryBus.execute<GetAdminPaymentsQuery, AdminPaymentsPageModel>(
      query,
    );
  }

  @Subscription(() => AdminPaymentsPageModel, {
    name: 'payments',
    resolve: (loadPage: LoadPaymentsPage) => loadPage(),
  })
  payments(
    @Context('req') request: RequestWithAdmin,
    @Args('page', { type: () => Int, defaultValue: 1 }) page: number,
    @Args('pageSize', { type: () => Int, defaultValue: 8 }) pageSize: number,
    @Args('searchByUsername', { type: () => String, nullable: true })
    searchByUsername: string | null | undefined,
    @Args('sortBy', {
      type: () => AdminPaymentSortBy,
      defaultValue: AdminPaymentSortBy.DATE,
    })
    sortBy: AdminPaymentSortBy,
    @Args('sortDirection', {
      type: () => SortDirection,
      defaultValue: SortDirection.DESC,
    })
    sortDirection: SortDirection,
    @Args('skip', { type: () => Boolean, defaultValue: false })
    skip: boolean = false,
  ): AsyncIterableIterator<LoadPaymentsPage> {
    if (skip) {
      return {
        [Symbol.asyncIterator](this: AsyncIterableIterator<LoadPaymentsPage>) {
          return this;
        },
        next: () => Promise.resolve({ done: true, value: undefined }),
        return: () => Promise.resolve({ done: true, value: undefined }),
      };
    }

    validatePagination(page, pageSize);
    const query = new GetAdminPaymentsQuery({
      page,
      pageSize,
      searchByUsername: searchByUsername?.trim() || undefined,
      sortBy,
      sortDirection,
    });

    const loadPage = () =>
      this.queryBus.execute<GetAdminPaymentsQuery, AdminPaymentsPageModel>(
        query,
      );
    const expiresAt = request.admin.exp * 1000;
    const changes = this.pubSub.asyncIterableIterator<never>(
      PAYMENTS_CHANGED_EVENT,
    );

    // Начинаем слушать изменения до первого запроса страницы.
    let nextChange = changes.next();
    let isFirstPage = true;

    return {
      [Symbol.asyncIterator](this: AsyncIterableIterator<LoadPaymentsPage>) {
        return this;
      },
      async next() {
        if (isFirstPage) {
          isFirstPage = false;
        } else {
          const { done } = await nextChange;
          if (done) return { done: true, value: undefined };
          nextChange = changes.next();
        }

        if (Date.now() >= expiresAt) return changes.return();
        return { done: false, value: loadPage };
      },
      return: () => changes.return(),
    };
  }
}
