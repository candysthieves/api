import { Inject, Injectable } from '@nestjs/common';
import { Kysely, sql } from 'kysely';
import type {
  AdminPaymentSortField,
  GetAdminPaymentsContract,
  SubscriptionHistorySort,
  SubscriptionHistorySortField,
} from '@libs/contracts';
import { KYSELY_CLICKHOUSE } from '../../../../../database/database.constants.js';
import type {
  PaymentDatabase,
  PaymentProvider,
  PaymentStatus,
} from '../../../../../database/types/payment-database.type.js';

export type SubscriptionHistoryRow = {
  id: string;
  createdAtSeconds: number;
  paymentDateSeconds: number | null;
  amount: number | string;
  provider: PaymentProvider;
  status: PaymentStatus;
  subscriptionName: string;
  subscriptionType: string;
  durationDays: number;
};

const HISTORY_SORT_COLUMNS = {
  subscriptionType: 'subscription_types.namePaymentStatus',
  price: 'payments.amount',
  paymentService: 'payments.provider',
  paymentDate: 'payments.paymentDate',
} as const satisfies Record<SubscriptionHistorySortField, string>;

const ADMIN_PAYMENT_SORT_COLUMNS = {
  username: sql<string>`lowerUTF8(${sql.ref('payments.userName')})`,
  date: sql.ref('payments.createdAt'),
  amount: sql.ref('payments.amount'),
  paymentMethod: sql<string>`toString(${sql.ref('payments.provider')})`,
} satisfies Record<AdminPaymentSortField, unknown>;

const HISTORY_COLUMNS = [
  'payments.id as id',
  sql<number>`toUnixTimestamp(${sql.ref('payments.createdAt')})`.as(
    'createdAtSeconds',
  ),
  sql<number | null>`toUnixTimestamp(${sql.ref('payments.paymentDate')})`.as(
    'paymentDateSeconds',
  ),
  'payments.amount as amount',
  'payments.provider as provider',
  'payments.status as status',
  'tariffs.name as subscriptionName',
  'tariffs.durationDays as durationDays',
  'subscription_types.namePaymentStatus as subscriptionType',
] as const;

export type AdminPaymentRow = SubscriptionHistoryRow & {
  userId: string;
  username: string;
};

@Injectable()
export class PaymentsQueryRepository {
  constructor(
    @Inject(KYSELY_CLICKHOUSE)
    private readonly db: Kysely<PaymentDatabase>,
  ) {}

  async findHistory(
    userId: string,
    page: number,
    pageSize: number,
    sort: SubscriptionHistorySort = {},
  ): Promise<{ items: SubscriptionHistoryRow[]; totalCount: number }> {
    const query = this.paymentHistory().where('payments.userId', '=', userId);

    const { sortBy, sortDirection } = sort;
    const column =
      sortBy && Object.hasOwn(HISTORY_SORT_COLUMNS, sortBy)
        ? HISTORY_SORT_COLUMNS[sortBy]
        : 'payments.createdAt';
    const direction = sortDirection === 'asc' ? 'asc' : 'desc';
    let itemsQuery = query.select(HISTORY_COLUMNS);
    if (column === 'payments.paymentDate') {
      itemsQuery = itemsQuery.orderBy(
        sql`isNull(${sql.ref('payments.paymentDate')})`,
        'asc',
      );
    }

    const [items, count] = await Promise.all([
      itemsQuery
        .orderBy(column, direction)
        .orderBy('payments.id', direction)
        .limit(pageSize)
        .offset((page - 1) * pageSize)
        .execute(),
      query
        .select(sql<number | string>`count(*)`.as('totalCount'))
        .executeTakeFirstOrThrow(),
    ]);

    return { items, totalCount: Number(count.totalCount) };
  }

  async findAdminPayments({
    page,
    pageSize,
    searchByUsername,
    sortBy,
    sortDirection,
  }: GetAdminPaymentsContract): Promise<{
    items: AdminPaymentRow[];
    totalCount: number;
  }> {
    let query = this.paymentHistory().where('payments.status', '=', 'succeeded');

    if (searchByUsername) {
      query = query.where(
        sql<boolean>`positionCaseInsensitiveUTF8(${sql.ref('payments.userName')}, ${searchByUsername}) > 0`,
      );
    }

    const itemsQuery = query.select([
      ...HISTORY_COLUMNS,
      'payments.userId as userId',
      'payments.userName as username',
    ]);
    const direction = sortDirection === 'asc' ? 'asc' : 'desc';
    const sortColumn = Object.hasOwn(ADMIN_PAYMENT_SORT_COLUMNS, sortBy)
      ? ADMIN_PAYMENT_SORT_COLUMNS[sortBy]
      : ADMIN_PAYMENT_SORT_COLUMNS.date;
    const [items, count] = await Promise.all([
      itemsQuery
        .orderBy(sortColumn, direction)
        .orderBy('payments.id', direction)
        .limit(pageSize)
        .offset((page - 1) * pageSize)
        .execute(),
      query
        .select(sql<number | string>`count(*)`.as('totalCount'))
        .executeTakeFirstOrThrow(),
    ]);

    return { items, totalCount: Number(count.totalCount) };
  }

  private paymentHistory() {
    return this.db
      .selectFrom('payments')
      .innerJoin('tariffs', 'tariffs.id', 'payments.tariffId')
      .innerJoin(
        'subscription_types',
        'subscription_types.id',
        'tariffs.subscriptionTypeId',
      );
  }
}
