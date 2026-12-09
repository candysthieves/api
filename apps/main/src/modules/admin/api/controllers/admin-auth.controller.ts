import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiTags } from '@nestjs/swagger';
import { type Request, type Response } from 'express';
import { CookieAdapter } from '../../../../core/adapters/cookie.adapter.js';
import { AccessTokenType } from '../../../../core/types/access-token.type.js';
import { AccessAndRefreshTokensType } from '../../../../core/types/access-and-refresh-tokens.type.js';
import {
  type JwtAdminAccessPayload,
  type JwtAdminRefreshPayload,
} from '../../../../core/types/jwt-payload.type.js';
import {
  ApiAdminLogin,
  ApiAdminLogout,
  ApiAdminMe,
  ApiAdminRefreshToken,
} from '../../../../core/swagger/auth-dto/admin-auth.swagger.js';
import { AdminLoginDto } from '../dto/auth/admin-login.dto.js';
import { Admin } from '../decorators/admin.decorator.js';
import { AdminGuard } from '../guards/admin.guard.js';
import { AdminRefreshTokenGuard } from '../guards/admin-refresh-token.guard.js';
import { AdminProfileViewType } from '../../../user-accounts/api/view-types/auth/profile-view.type.js';
import { AdminLoginCommand } from '../../application/use-cases/auth-use-cases/admin-login.usecase.js';
import { AdminRefreshTokenCommand } from '../../application/use-cases/auth-use-cases/admin-refresh-token.usecase.js';
import { AdminLogoutCommand } from '../../application/use-cases/auth-use-cases/admin-logout.usecase.js';
import { AdminProfileQuery } from '../../application/query-handler/auth/admin-profile.query-handler.js';

@ApiTags('Admin Authentication')
@Controller('admin/auth')
export class AdminAuthController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly cookieAdapter: CookieAdapter,
  ) {}

  @Post('login')
  @ApiAdminLogin()
  @HttpCode(HttpStatus.OK)
  async login(
    @Res({ passthrough: true }) res: Response,
    @Req() req: Request,
    @Body() loginDto: AdminLoginDto,
  ): Promise<AccessTokenType> {
    const { accessToken, refreshToken } = await this.commandBus.execute<
      AdminLoginCommand,
      AccessAndRefreshTokensType
    >(
      new AdminLoginCommand(
        loginDto,
        req.ip ?? '',
        typeof req.headers['user-agent'] === 'string'
          ? req.headers['user-agent']
          : '',
      ),
    );
    this.cookieAdapter.setRefreshCookie(res, refreshToken);

    return { accessToken };
  }

  @Post('refresh-token')
  @UseGuards(AdminRefreshTokenGuard)
  @ApiAdminRefreshToken()
  @HttpCode(HttpStatus.OK)
  async refreshToken(
    @Res({ passthrough: true }) res: Response,
    @Admin() Admin: JwtAdminRefreshPayload,
  ): Promise<AccessTokenType> {
    const { accessToken, refreshToken } = await this.commandBus.execute<
      AdminRefreshTokenCommand,
      AccessAndRefreshTokensType
    >(new AdminRefreshTokenCommand(Admin));
    this.cookieAdapter.setRefreshCookie(res, refreshToken);

    return { accessToken };
  }

  @Post('logout')
  @UseGuards(AdminRefreshTokenGuard)
  @ApiAdminLogout()
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Res({ passthrough: true }) res: Response,
    @Admin() Admin: JwtAdminRefreshPayload,
  ): Promise<void> {
    await this.commandBus.execute<AdminLogoutCommand, void>(
      new AdminLogoutCommand(Admin),
    );

    this.cookieAdapter.clearRefreshCookie(res);
  }

  @Get('me')
  @UseGuards(AdminGuard)
  @ApiAdminMe()
  async me(
    @Admin() Admin: JwtAdminAccessPayload,
  ): Promise<AdminProfileViewType> {
    return this.queryBus.execute<AdminProfileQuery, AdminProfileViewType>(
      new AdminProfileQuery(Admin.userId),
    );
  }
}
