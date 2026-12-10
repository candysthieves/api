import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ApiTags } from '@nestjs/swagger';
import { PositiveIntPipe } from '../../../user-accounts/api/pipes/positive-int.pipe.js';
import {
  ApiDeleteAllUsers,
  ApiDeleteUser,
} from '../../../../core/swagger/user-dto/delete-users.swagger.js';
import { DeleteAllUsersCommand } from '../../../user-accounts/application/use-cases/users-use-cases/delete-all-users.usecase.js';
import { DeleteUserCommand } from '../../../user-accounts/application/use-cases/users-use-cases/delete-user.usecase.js';
import { Permissions } from '../decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../guards/permissions.guard.js';
import { AdminGuard } from '../guards/admin.guard.js';
import { BanUserDto } from '../dto/ban-user.dto.js';
import { BanUserCommand } from '../../../user-accounts/application/use-cases/users-use-cases/ban-user.usecase.js';
import { UnbanUserCommand } from '../../../user-accounts/application/use-cases/users-use-cases/unban-user.usecase.js';
import {
  ApiBanUser,
  ApiUnbanUser,
} from '../../../../core/swagger/user-dto/update-user-ban.swagger.js';

@ApiTags('Admin Users')
@UseGuards(AdminGuard, PermissionsGuard)
@Controller('admin/users')
export class AdminUsersController {
  constructor(private readonly commandBus: CommandBus) {}

  @Patch(':userId/ban')
  @Permissions('users:block')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBanUser()
  async banUser(
    @Param('userId', PositiveIntPipe) userId: number,
    @Body() dto: BanUserDto,
  ): Promise<void> {
    await this.commandBus.execute<BanUserCommand, void>(
      new BanUserCommand(userId, dto.reasonId),
    );
  }

  @Patch(':userId/unban')
  @Permissions('users:block')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiUnbanUser()
  async unbanUser(
    @Param('userId', PositiveIntPipe) userId: number,
  ): Promise<void> {
    await this.commandBus.execute<UnbanUserCommand, void>(
      new UnbanUserCommand(userId),
    );
  }

  @Delete(':userId')
  @Permissions('users:delete')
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
  @Permissions('users:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiDeleteAllUsers()
  async deleteAllUsers(): Promise<void> {
    await this.commandBus.execute<DeleteAllUsersCommand, void>(
      new DeleteAllUsersCommand(),
    );
  }
}
