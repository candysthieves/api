import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type {
  AdminPaymentsPageContract,
  GetAdminPaymentsContract,
} from '@libs/contracts';
import { SubscriptionHistoryMapper } from '../../api/mappers/subscription-history.mapper.js';
import { PaymentsQueryRepository } from '../../infrastructure/repositories/payments/payments.query.repository.js';

export class GetAdminPaymentsQuery {
  constructor(
    public readonly getAdminPaymentsContract: GetAdminPaymentsContract,
  ) {}
}

@QueryHandler(GetAdminPaymentsQuery)
export class GetAdminPaymentsQueryHandler implements IQueryHandler<
  GetAdminPaymentsQuery,
  AdminPaymentsPageContract
> {
  constructor(private readonly payments: PaymentsQueryRepository) {}

  async execute({
    getAdminPaymentsContract,
  }: GetAdminPaymentsQuery): Promise<AdminPaymentsPageContract> {
    const result = await this.payments.findAdminPayments(
      getAdminPaymentsContract,
    );
    return SubscriptionHistoryMapper.toAdminPaymentsPage(
      result,
      getAdminPaymentsContract,
    );
  }
}
