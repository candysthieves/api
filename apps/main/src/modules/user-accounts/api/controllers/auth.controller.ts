import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Req,
  Res,
  UseGuards,
  Get,
  Query,
} from '@nestjs/common';
import { type Request, type Response } from 'express';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ApiTags } from '@nestjs/swagger';
import { RegistrationCommand } from '../../application/use-cases/auth-use-cases/registration.usecase.js';
import { RegistrationDto } from '../dto/auth/registration.dto.js';
import { LoginDto } from '../dto/auth/login.dto.js';
import { AccessTokenType } from '../../../../core/types/access-token.type.js';
import { LoginCommand } from '../../application/use-cases/auth-use-cases/login.usecase.js';
import { AccessAndRefreshTokensType } from '../../../../core/types/access-and-refresh-tokens.type.js';
import { CookieAdapter } from '../../../../core/adapters/cookie.adapter.js';
import { RefreshTokenGuard } from '../guards/refresh-token.guard.js';
import { LogoutCommand } from '../../application/use-cases/auth-use-cases/logout.usecase.js';
import { User } from '../decorators/user.decorator.js';
import {
  type JwtAccessPayload,
  type JwtRefreshPayload,
} from '../../../../core/types/jwt-payload.type.js';
import { RefreshTokenCommand } from '../../application/use-cases/auth-use-cases/refresh-token,usecase.js';
import { RegistrationConfirmationDto } from '../dto/auth/registration-confirmation.dto.js';
import { ConfirmEmailCommand } from '../../application/use-cases/auth-use-cases/confirm-email.usecase.js';
import { ResendEmailDto } from '../dto/auth/resend-email.dto.js';
import { ResendEmailCommand } from '../../application/use-cases/auth-use-cases/resend-email.usecase.js';
import { PasswordRecoveryDto } from '../dto/auth/password-recovery.dto.js';
import { PasswordRecoveryCommand } from '../../application/use-cases/auth-use-cases/password-recovery.usecase.js';
import { ValidatePasswordRecoveryCodeDto } from '../dto/auth/validate-password-recovery-code.dto.js';
import { ValidatePasswordRecoveryCodeCommand } from '../../application/use-cases/auth-use-cases/validate-password-recovery-code.usecase.js';
import { NewPasswordDto } from '../dto/auth/new-password.dto.js';
import { NewPasswordCommand } from '../../application/use-cases/auth-use-cases/new-password.usecase.js';
import { type RequestWithUser } from '../../../../core/types/request-with-user.type.js';
import { OAuthProfileDto } from '../dto/auth/oauth-profile.dto.js';
import { GoogleAuthGuard } from '../guards/oAuth/google-auth.guard.js';
import { GithubAuthGuard } from '../guards/oAuth/github-auth.guard.js';
import { RecaptchaAdapter } from '../../../../core/adapters/recaptcha.adapter.js';
import { GoogleOAuthLoginCommand } from '../../application/use-cases/auth-use-cases/google-oauth-login.usecase.js';
import { GithubOAuthLoginCommand } from '../../application/use-cases/auth-use-cases/github-oauth-login.usecase.js';
import { AppConfig } from '../../../../app.config.js';
import { ApiRegistrationNewUser } from '../../../../core/swagger/auth-dto/regestration.swagger.js';
import { ApiLogin } from '../../../../core/swagger/auth-dto/login.swagger.js';
import { ApiRefreshToken } from '../../../../core/swagger/auth-dto/refresh-token.swagger.js';
import { ApiRegistrationConfirmation } from '../../../../core/swagger/auth-dto/confirm-registration.swagger.js';
import { ApiResendConfirmationEmail } from '../../../../core/swagger/auth-dto/resend-confirmation-email.swagger.js';
import { ApiPasswordRecovery } from '../../../../core/swagger/auth-dto/password-recovery.swagger.js';
import { ApiRecoveryPasswordValidate } from '../../../../core/swagger/auth-dto/recovery-password-validate.swagger.js';
import { ApiNewPassword } from '../../../../core/swagger/auth-dto/new-password.swagger.js';
import { ApiLogout } from '../../../../core/swagger/auth-dto/logout.swagger.js';
import { ApiGoogleCallback } from '../../../../core/swagger/auth-dto/google-oauth-callback.swagger.js';
import { ApiGoogleAuth } from '../../../../core/swagger/auth-dto/google-oauth.swagger.js';
import { ApiGithubAuth } from '../../../../core/swagger/auth-dto/github-oauth.swagger.js';
import { ApiGithubCallback } from '../../../../core/swagger/auth-dto/github-oauth-callback.swagger.js';
import { ProfileViewType } from '../view-types/auth/profile-view.type.js';

import { MeAccessTokenGuard } from '../guards/me-access-token.guard.js';
import { MeAuth } from '../decorators/me-auth.decorator.js';
import { ApiGetProfile } from '../../../../core/swagger/auth-dto/get-profile.swagger.js';
import { ProfileQuery } from '../../application/query-handler/auth/profile.query-handler.js';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly config: AppConfig,
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    private readonly cookieAdapter: CookieAdapter,
    private readonly recaptchaService: RecaptchaAdapter,
  ) {}

  @Post('registration')
  @ApiRegistrationNewUser()
  @HttpCode(HttpStatus.CREATED)
  async registration(@Body() registrationDto: RegistrationDto) {
    await this.commandBus.execute<RegistrationCommand, void>(
      new RegistrationCommand(registrationDto),
    );
  }

  @Post('login')
  @ApiLogin()
  @HttpCode(HttpStatus.OK)
  async login(
    @Res({ passthrough: true }) res: Response,
    @Req() req: Request,
    @Body() loginDto: LoginDto,
  ): Promise<AccessTokenType> {
    const { accessToken, refreshToken } = await this.commandBus.execute<
      LoginCommand,
      AccessAndRefreshTokensType
    >(
      new LoginCommand(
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
  @UseGuards(RefreshTokenGuard)
  @ApiRefreshToken()
  @HttpCode(HttpStatus.OK)
  async refreshToken(
    @Res({ passthrough: true }) res: Response,
    @User() user: JwtRefreshPayload,
  ): Promise<AccessTokenType> {
    const { accessToken, refreshToken } = await this.commandBus.execute<
      RefreshTokenCommand,
      AccessAndRefreshTokensType
    >(new RefreshTokenCommand(user));
    this.cookieAdapter.setRefreshCookie(res, refreshToken);
    return { accessToken };
  }

  @Post('registration-confirmation')
  @ApiRegistrationConfirmation()
  @HttpCode(HttpStatus.NO_CONTENT)
  async registrationConfirmation(@Body() dto: RegistrationConfirmationDto) {
    await this.commandBus.execute<ConfirmEmailCommand, void>(
      new ConfirmEmailCommand(dto.code),
    );
  }

  @Post('resend-confirmation-email')
  @ApiResendConfirmationEmail()
  @HttpCode(HttpStatus.NO_CONTENT)
  async resendConfirmationEmail(@Body() dto: ResendEmailDto) {
    return this.commandBus.execute<ResendEmailCommand, void>(
      new ResendEmailCommand(dto.email),
    );
  }

  @Post('password-recovery')
  @ApiPasswordRecovery()
  @HttpCode(HttpStatus.NO_CONTENT)
  async passwordRecovery(@Body() dto: PasswordRecoveryDto): Promise<void> {
    await this.recaptchaService.verifyPasswordRecovery(dto.recaptchaToken);
    await this.commandBus.execute<PasswordRecoveryCommand, void>(
      new PasswordRecoveryCommand(dto.email),
    );
  }

  @Get('password-recovery/validate')
  @ApiRecoveryPasswordValidate()
  @HttpCode(HttpStatus.NO_CONTENT)
  async validatePasswordRecoveryCode(
    @Query() dto: ValidatePasswordRecoveryCodeDto,
  ): Promise<void> {
    await this.commandBus.execute<ValidatePasswordRecoveryCodeCommand, void>(
      new ValidatePasswordRecoveryCodeCommand(dto.recoveryCode),
    );
  }

  @Post('new-password')
  @ApiNewPassword()
  @HttpCode(HttpStatus.NO_CONTENT)
  async newPassword(@Body() dto: NewPasswordDto): Promise<void> {
    await this.commandBus.execute<NewPasswordCommand, void>(
      new NewPasswordCommand(dto),
    );
  }

  @Post('logout')
  @UseGuards(RefreshTokenGuard)
  @ApiLogout()
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Res({ passthrough: true }) res: Response,
    @User() user: JwtRefreshPayload,
  ): Promise<void> {
    await this.commandBus.execute<LogoutCommand, void>(new LogoutCommand(user));

    this.cookieAdapter.clearRefreshCookie(res);
  }

  @Get('google')
  @UseGuards(GoogleAuthGuard)
  @ApiGoogleAuth()
  // TODO: добавить и проверять OAuth state для защиты callback от CSRF.
  googleLogin(): void {}

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  @ApiGoogleCallback()
  async googleCallback(
    @Res() res: Response,
    @Req() req: RequestWithUser<OAuthProfileDto>,
  ) {
    const { refreshToken } = await this.commandBus.execute<
      GoogleOAuthLoginCommand,
      AccessAndRefreshTokensType
    >(
      new GoogleOAuthLoginCommand(
        req.user,
        req.ip ?? '',
        typeof req.headers['user-agent'] === 'string'
          ? req.headers['user-agent']
          : '',
      ),
    );

    this.cookieAdapter.setRefreshCookie(res, refreshToken);

    return res.redirect(`${this.config.clientUrl}/oauth/success`);
  }

  @Get('github')
  @UseGuards(GithubAuthGuard)
  @ApiGithubAuth()
  // TODO: добавить и проверять OAuth state для защиты callback от CSRF.
  githubLogin(): void {}

  @Get('github/callback')
  @UseGuards(GithubAuthGuard)
  @ApiGithubCallback()
  async githubCallback(
    @Res() res: Response,
    @Req() req: RequestWithUser<OAuthProfileDto>,
  ) {
    const { refreshToken } = await this.commandBus.execute<
      GithubOAuthLoginCommand,
      AccessAndRefreshTokensType
    >(
      new GithubOAuthLoginCommand(
        req.user,
        req.ip ?? '',
        typeof req.headers['user-agent'] === 'string'
          ? req.headers['user-agent']
          : '',
      ),
    );

    this.cookieAdapter.setRefreshCookie(res, refreshToken);

    return res.redirect(`${this.config.clientUrl}/oauth/success`);
  }

  @Get('me')
  @ApiGetProfile()
  @UseGuards(MeAccessTokenGuard)
  async profile(@MeAuth() auth: JwtAccessPayload): Promise<ProfileViewType> {
    return this.queryBus.execute<ProfileQuery, ProfileViewType>(
      new ProfileQuery(auth),
    );
  }
}
