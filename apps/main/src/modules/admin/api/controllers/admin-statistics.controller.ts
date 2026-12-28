import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ApiGetAdminStatistics } from '../../../../core/swagger/admin-dto/get-admin-statistics.swagger.js';
import { GetAdminStatisticsQuery } from '../../application/query-handler/statistics/get-admin-statistics.query-handler.js';
import { Permissions } from '../decorators/require-permissions.decorator.js';
import { GetAdminStatisticsQueryDto } from '../dto/get-admin-statistics-query.dto.js';
import { AdminGuard } from '../guards/admin.guard.js';
import { PermissionsGuard } from '../guards/permissions.guard.js';
import { AdminStatisticsViewType } from '../view-types/admin-statistics-view.type.js';

@ApiTags('Admins')
@ApiBearerAuth('accessToken')
@UseGuards(AdminGuard, PermissionsGuard)
@Permissions('statistics:read')
@Controller('admin/statistics')
export class AdminStatisticsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  @ApiGetAdminStatistics()
  async getStatistics(
    @Query() query: GetAdminStatisticsQueryDto,
  ): Promise<AdminStatisticsViewType> {
    return this.queryBus.execute<
      GetAdminStatisticsQuery,
      AdminStatisticsViewType
    >(new GetAdminStatisticsQuery(query.type, query.from, query.to));
  }
}
