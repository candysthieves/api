import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiTags } from '@nestjs/swagger';
import { ApiAddModeratorPermissions } from '../../../../core/swagger/moderator-dto/add-moderator-permissions.swagger.js';
import { ModeratorIdParamsDto } from '../dto/moderator-id-params.dto.js';
import { AddModeratorPermissionsCommand } from '../../application/use-cases/add-moderator-permissions.usecase.js';
import { Permissions } from '../decorators/require-permissions.decorator.js';
import { AddModeratorPermissionsDto } from '../dto/add-moderator-permissions.dto.js';
import { AdminGuard } from '../guards/admin.guard.js';
import { PermissionsGuard } from '../guards/permissions.guard.js';

@ApiTags('Moderator Permissions')
@UseGuards(AdminGuard, PermissionsGuard)
@Permissions('roles:manage')
@Controller('admin/moderators')
export class ModeratorPermissionsController {
  constructor(private readonly commandBus: CommandBus) {}

  @Put(':moderatorId/permissions')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiAddModeratorPermissions()
  async addPermissions(
    @Param() { moderatorId }: ModeratorIdParamsDto,
    @Body() dto: AddModeratorPermissionsDto,
  ): Promise<void> {
    await this.commandBus.execute<AddModeratorPermissionsCommand, void>(
      new AddModeratorPermissionsCommand(moderatorId, dto.permissions),
    );
  }
}
