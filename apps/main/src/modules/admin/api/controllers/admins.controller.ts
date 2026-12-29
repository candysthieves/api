import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ApiGetAdmins } from '../../../../core/swagger/admin-dto/get-admins.swagger.js';
import { GetAdminsQuery } from '../../application/query-handler/admins/get-admins.query-handler.js';
import { Permissions } from '../decorators/require-permissions.decorator.js';
import { GetAdminsQueryDto } from '../dto/get-admins-query.dto.js';
import { AdminGuard } from '../guards/admin.guard.js';
import { PermissionsGuard } from '../guards/permissions.guard.js';
import { AdminUserViewType } from '../view-types/admin-user-view.type.js';

@ApiTags('Admins')
@ApiBearerAuth('accessToken')
@UseGuards(AdminGuard, PermissionsGuard)
@Permissions('roles:read')
@Controller('admin/admins')
export class AdminsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  @ApiGetAdmins()
  async getAdmins(
    @Query() query: GetAdminsQueryDto,
  ): Promise<AdminUserViewType[]> {
    return this.queryBus.execute<GetAdminsQuery, AdminUserViewType[]>(
      new GetAdminsQuery(query.status),
    );
  }
}
