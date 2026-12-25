import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { GetAdminPaymentsContract } from '@libs/contracts';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { PaymentsTcpService } from '../../../../payments/application/payments-tcp.service.js';
import { UsersQueryRepository } from '../../../../user-accounts/infrastructure/repositories/user-repositories/users.query.repository.js';
import { UserPaymentsMapper } from '../../../api/mappers/user-payments.mapper.js';
import { AdminPaymentsPageModel } from '../../../api/models/admin-payments.model.js';

export class GetAdminPaymentsQuery {
  constructor(
    public readonly getAdminPaymentsContract: GetAdminPaymentsContract,
  ) {}
}

@QueryHandler(GetAdminPaymentsQuery)
export class GetAdminPaymentsQueryHandler implements IQueryHandler<
  GetAdminPaymentsQuery,
  AdminPaymentsPageModel
> {
  constructor(
    private readonly paymentsTcpService: PaymentsTcpService,
    private readonly usersQueryRepository: UsersQueryRepository,
  ) {}

  async execute({
    getAdminPaymentsContract,
  }: GetAdminPaymentsQuery): Promise<AdminPaymentsPageModel> {
    const { data, error } = await this.paymentsTcpService.getAdminPayments(
      getAdminPaymentsContract,
    );
    const isInvalidResponse = error != null || data == null;
    if (isInvalidResponse) {
      DomainExceptions.serviceUnavailable(
        ErrorStatus.SUBSCRIPTION_RETRIEVAL_FAILED,
        'payments',
        'Failed to get subscription payments',
      );
    }

    const userIds = new Set(data.items.map(({ userId }) => Number(userId)));
    const users = await this.usersQueryRepository.findAvatarPreviewsByIds([
      ...userIds,
    ]);
    return UserPaymentsMapper.toGraphQLAdminPaymentsPage(data, users);
  }
}
