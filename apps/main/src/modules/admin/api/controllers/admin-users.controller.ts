import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserIdParamsDto } from '../../../user-accounts/api/dto/users/user-id-params.dto.js';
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
import { UpdateUserVerificationDto } from '../dto/update-user-verification.dto.js';
import { UpdateUserVerificationCommand } from '../../application/use-cases/update-user-verification.usecase.js';
import { GetBanReasonsQuery } from '../../application/query-handler/users/get-ban-reasons.query-handler.js';
import { BanReasonViewType } from '../view-types/ban-reason-view.type.js';
import { BanUserCommand } from '../../../user-accounts/application/use-cases/users-use-cases/ban-user.usecase.js';
import { UnbanUserCommand } from '../../../user-accounts/application/use-cases/users-use-cases/unban-user.usecase.js';
import {
  ApiBanUser,
  ApiUnbanUser,
} from '../../../../core/swagger/user-dto/user-ban.swagger.js';

@ApiTags('Admin Users')
@UseGuards(AdminGuard, PermissionsGuard)
@Controller('admin/users')
export class AdminUsersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get('ban-reasons')
  @Permissions('users:block')
  @ApiOperation({ summary: 'Получить список всех причин бана' })
  @ApiOkResponse({ type: [BanReasonViewType] })
  async getBanReasons(): Promise<BanReasonViewType[]> {
    return this.queryBus.execute<GetBanReasonsQuery, BanReasonViewType[]>(
      new GetBanReasonsQuery(),
    );
  }

  @Patch(':userId/ban')
  @Permissions('users:block')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBanUser()
  async banUser(
    @Param() { userId }: UserIdParamsDto,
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
  async unbanUser(@Param() { userId }: UserIdParamsDto): Promise<void> {
    await this.commandBus.execute<UnbanUserCommand, void>(
      new UnbanUserCommand(userId),
    );
  }

  @Patch(':userId/verification')
  @Permissions('verification:approve')
  @HttpCode(HttpStatus.NO_CONTENT)
  async updateVerification(
    @Param() { userId }: UserIdParamsDto,
    @Body() dto: UpdateUserVerificationDto,
  ): Promise<void> {
    await this.commandBus.execute<UpdateUserVerificationCommand, void>(
      new UpdateUserVerificationCommand(userId, dto.isVerified),
    );
  }

  @Delete(':userId')
  @Permissions('users:delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiDeleteUser()
  async deleteUser(@Param() { userId }: UserIdParamsDto): Promise<void> {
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
