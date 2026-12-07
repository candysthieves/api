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
  type JwtAccessPayload,
  type JwtRefreshPayload,
} from '../../../../core/types/jwt-payload.type.js';
import {
  ApiSuperAdminLogin,
  ApiSuperAdminLogout,
  ApiSuperAdminMe,
  ApiSuperAdminRefreshToken,
} from '../../../../core/swagger/auth-dto/super-admin-auth.swagger.js';
import { SuperAdminLoginDto } from '../dto/auth/super-admin-login.dto.js';
import { SuperAdmin } from '../decorators/super-admin.decorator.js';
import { SuperAdminGuard } from '../guards/super-admin.guard.js';
import { SuperAdminRefreshTokenGuard } from '../guards/super-admin-refresh-token.guard.js';
import { SuperAdminProfileViewType } from '../view-types/auth/profile-view.type.js';
import { SuperAdminLoginCommand } from '../../application/use-cases/auth-use-cases/super-admin-login.usecase.js';
import { SuperAdminRefreshTokenCommand } from '../../application/use-cases/auth-use-cases/super-admin-refresh-token.usecase.js';
import { SuperAdminLogoutCommand } from '../../application/use-cases/auth-use-cases/super-admin-logout.usecase.js';
import { SuperAdminProfileQuery } from '../../application/query-handler/auth/super-admin-profile.query-handler.js';

@ApiTags('Super Admin Authentication')
@Controller('super-admin/auth')
export class SuperAdminAuthController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly cookieAdapter: CookieAdapter,
  ) {}

  @Post('login')
  @ApiSuperAdminLogin()
  @HttpCode(HttpStatus.OK)
  async login(
    @Res({ passthrough: true }) res: Response,
    @Req() req: Request,
    @Body() loginDto: SuperAdminLoginDto,
  ): Promise<AccessTokenType> {
    const { accessToken, refreshToken } = await this.commandBus.execute<
      SuperAdminLoginCommand,
      AccessAndRefreshTokensType
    >(
      new SuperAdminLoginCommand(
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
  @UseGuards(SuperAdminRefreshTokenGuard)
  @ApiSuperAdminRefreshToken()
  @HttpCode(HttpStatus.OK)
  async refreshToken(
    @Res({ passthrough: true }) res: Response,
    @SuperAdmin() superAdmin: JwtRefreshPayload,
  ): Promise<AccessTokenType> {
    const { accessToken, refreshToken } = await this.commandBus.execute<
      SuperAdminRefreshTokenCommand,
      AccessAndRefreshTokensType
    >(new SuperAdminRefreshTokenCommand(superAdmin));
    this.cookieAdapter.setRefreshCookie(res, refreshToken);

    return { accessToken };
  }

  @Post('logout')
  @UseGuards(SuperAdminRefreshTokenGuard)
  @ApiSuperAdminLogout()
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Res({ passthrough: true }) res: Response,
    @SuperAdmin() superAdmin: JwtRefreshPayload,
  ): Promise<void> {
    await this.commandBus.execute<SuperAdminLogoutCommand, void>(
      new SuperAdminLogoutCommand(superAdmin),
    );

    this.cookieAdapter.clearRefreshCookie(res);
  }

  @Get('me')
  @UseGuards(SuperAdminGuard)
  @ApiSuperAdminMe()
  async me(
    @SuperAdmin() superAdmin: JwtAccessPayload,
  ): Promise<SuperAdminProfileViewType> {
    return this.queryBus.execute<
      SuperAdminProfileQuery,
      SuperAdminProfileViewType
    >(new SuperAdminProfileQuery(superAdmin.userId));
  }
}
