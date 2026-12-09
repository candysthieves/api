import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PositiveIntPipe } from '../../../user-accounts/api/pipes/positive-int.pipe.js';
import {
  ApiDeleteAllUsers,
  ApiDeleteUser,
} from '../../../../core/swagger/user-dto/delete-users.swagger.js';
import { DeleteAllUsersCommand } from '../../../user-accounts/application/use-cases/users-use-cases/delete-all-users.usecase.js';
import { DeleteUserCommand } from '../../../user-accounts/application/use-cases/users-use-cases/delete-user.usecase.js';
import { RequirePermissions } from '../decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../guards/permissions.guard.js';
import { SuperAdminGuard } from '../guards/admin.guard.js';

@ApiTags('Admin Users')
@ApiBearerAuth()
@UseGuards(SuperAdminGuard, PermissionsGuard)
@Controller('super-admin/users')
export class SuperAdminUsersController {
  constructor(private readonly commandBus: CommandBus) {}

  @Delete(':userId')
  @RequirePermissions('users:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiDeleteUser()
  async deleteUser(
    @Param('userId', PositiveIntPipe) userId: number,
  ): Promise<void> {
    await this.commandBus.execute<DeleteUserCommand, void>(
      new DeleteUserCommand(userId),
    );
  }

  @Delete()
  @RequirePermissions('users:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiDeleteAllUsers()
  async deleteAllUsers(): Promise<void> {
    await this.commandBus.execute<DeleteAllUsersCommand, void>(
      new DeleteAllUsersCommand(),
    );
  }
}
