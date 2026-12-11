import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { BanReasonViewType } from '../../../api/view-types/ban-reason-view.type.js';
import { BanReasonsRepository } from '../../../infrastructure/repositories/admin-repositories/ban-reasons.repository.js';

export class GetBanReasonsQuery {}

@QueryHandler(GetBanReasonsQuery)
export class GetBanReasonsQueryHandler implements IQueryHandler<
  GetBanReasonsQuery,
  BanReasonViewType[]
> {
  constructor(private readonly banReasonsRepository: BanReasonsRepository) {}

  async execute(): Promise<BanReasonViewType[]> {
    return this.banReasonsRepository.findAll();
  }
}
