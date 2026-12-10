import { Controller, Get, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ApiTags } from '@nestjs/swagger';
import { ApiGetPermissions } from '../../../../core/swagger/moderator-dto/get-permissions.swagger.js';
import { GetPermissionsQuery } from '../../application/query-handler/permissions/get-permissions.query-handler.js';
import { Permissions } from '../decorators/require-permissions.decorator.js';
import { AdminGuard } from '../guards/admin.guard.js';
import { PermissionsGuard } from '../guards/permissions.guard.js';
import { PermissionViewType } from '../view-types/permission-view.type.js';

@ApiTags('Admin Permissions')
@UseGuards(AdminGuard, PermissionsGuard)
@Permissions('roles:manage')
@Controller('admin/permissions')
export class AdminPermissionsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  @ApiGetPermissions()
  async getPermissions(): Promise<PermissionViewType[]> {
    return this.queryBus.execute<GetPermissionsQuery, PermissionViewType[]>(
      new GetPermissionsQuery(),
    );
  }
}
