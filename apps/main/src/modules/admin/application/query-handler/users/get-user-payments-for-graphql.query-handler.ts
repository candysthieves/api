import { IQueryHandler, QueryBus, QueryHandler } from '@nestjs/cqrs';
import type { SubscriptionHistorySort } from '@libs/contracts';
import { validatePagination } from '../../helpers/validate-pagination.helper.js';
import { GetSubscriptionHistoryQuery } from '../../../../payments/application/query-handler/get-subscription-history.query-handler.js';
import { SubscriptionHistoryViewType } from '../../../../payments/api/view-types/subscription-history-view.type.js';
import { UserPaymentsMapper } from '../../../api/mappers/user-payments.mapper.js';
import { UserPaymentModel } from '../../../../user-accounts/api/models/user-payment.model.js';

export class GetUserPaymentsForGraphQLQuery {
  constructor(
    public readonly userId: number,
    public readonly page: number,
    public readonly pageSize: number,
    public readonly sort: SubscriptionHistorySort,
  ) {}
}

@QueryHandler(GetUserPaymentsForGraphQLQuery)
export class GetUserPaymentsForGraphQLQueryHandler implements IQueryHandler<
  GetUserPaymentsForGraphQLQuery,
  UserPaymentModel[]
> {
  constructor(private readonly queryBus: QueryBus) {}

  async execute({
    userId,
    page,
    pageSize,
    sort,
  }: GetUserPaymentsForGraphQLQuery): Promise<UserPaymentModel[]> {
    validatePagination(page, pageSize);
    const history = await this.queryBus.execute<
      GetSubscriptionHistoryQuery,
      SubscriptionHistoryViewType
    >(new GetSubscriptionHistoryQuery(String(userId), page, pageSize, sort));
    return history.items.map((payment) =>
      UserPaymentsMapper.toGraphQLUserPaymentModel(payment),
    );
  }
}
