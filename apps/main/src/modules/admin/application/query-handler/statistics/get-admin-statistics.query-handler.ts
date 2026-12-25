import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { AdminStatisticsType } from '../../../api/dto/get-admin-statistics-query.dto.js';
import { AdminStatisticsViewType } from '../../../api/view-types/admin-statistics-view.type.js';
import { AdminStatisticsRepository } from '../../../infrastructure/repositories/admin-repositories/admin-statistics.repository.js';

export class GetAdminStatisticsQuery {
  constructor(
    public readonly type: AdminStatisticsType,
    public readonly from: string,
    public readonly to: string,
  ) {}
}

@QueryHandler(GetAdminStatisticsQuery)
export class GetAdminStatisticsQueryHandler implements IQueryHandler<
  GetAdminStatisticsQuery,
  AdminStatisticsViewType
> {
  constructor(
    private readonly adminStatisticsRepository: AdminStatisticsRepository,
  ) {}

  async execute(
    query: GetAdminStatisticsQuery,
  ): Promise<AdminStatisticsViewType> {
    const start = new Date(`${query.from}T00:00:00.000Z`);
    const end = new Date(`${query.to}T00:00:00.000Z`);

    const isValidDate = (raw: string, d: Date) =>
      !Number.isNaN(d.getTime()) && d.toISOString().startsWith(raw);

    if (
      !isValidDate(query.from, start) ||
      !isValidDate(query.to, end) ||
      start > end
    ) {
      DomainExceptions.badRequest(
        ErrorStatus.VALIDATION_ERROR,
        'from',
        'from and to must be valid YYYY-MM-DD dates with from <= to',
      );
    }

    const msPerDay = 86_400_000;
    const periodMs = end.getTime() - start.getTime() + msPerDay;
    const prevStart = new Date(start.getTime() - periodMs);
    const prevEnd = new Date(start.getTime() - msPerDay);

    const [current, previous] = await Promise.all([
      this.adminStatisticsRepository.getUsersByDay(start, end),
      this.adminStatisticsRepository.getUsersByDay(prevStart, prevEnd),
    ]);

    // Temporary +50% boost for testing charts
    const boost = (items: typeof current) =>
      items.map((item) => ({ ...item, count: Math.round(item.count * 1.5) }));

    return {
      current: boost(current),
      previous: boost(previous),
    };
  }
}
