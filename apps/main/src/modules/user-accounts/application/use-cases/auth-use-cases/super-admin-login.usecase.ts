import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccessAndRefreshTokensType } from '../../../../../core/types/access-and-refresh-tokens.type.js';
import { SuperAdminLoginDto } from '../../../api/dto/auth/super-admin-login.dto.js';
import { HashAdapter } from '../../../../../core/adapters/hash.adapter.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { SuperAdminsRepository } from '../../../infrastructure/repositories/super-admin-repositories/super-admins.repository.js';
import { SuperAdminAuthSessionService } from '../../services/super-admin-auth-session.service.js';

export class SuperAdminLoginCommand {
  constructor(
    public readonly dto: SuperAdminLoginDto,
    public readonly ip: string,
    public readonly userAgent: string,
  ) {}
}

@CommandHandler(SuperAdminLoginCommand)
export class SuperAdminLoginUseCase implements ICommandHandler<
  SuperAdminLoginCommand,
  AccessAndRefreshTokensType
> {
  constructor(
    private readonly hashAdapter: HashAdapter,
    private readonly SuperAdminsRepository: SuperAdminsRepository,
    private readonly SuperAdminAuthSessionService: SuperAdminAuthSessionService,
  ) {}

  async execute({
    dto,
    ip,
    userAgent,
  }: SuperAdminLoginCommand): Promise<AccessAndRefreshTokensType> {
    const Admin =
      await this.SuperAdminsRepository.findByEmailWithPermissions(dto.email);

    if (!Admin) {
      DomainExceptions.unauthorized(
        ErrorStatus.SUPER_ADMIN_INVALID_CREDENTIALS,
        'credentials',
        'Invalid email or password',
      );
    }

    const isPasswordCorrect = await this.hashAdapter.compare(
      dto.password,
      Admin.password,
    );

    if (!isPasswordCorrect) {
      DomainExceptions.unauthorized(
        ErrorStatus.SUPER_ADMIN_INVALID_CREDENTIALS,
        'credentials',
        'Invalid email or password',
      );
    }

    const permissions = Admin.permissions.map((p) => p.permission.code);

    return this.SuperAdminAuthSessionService.createSessionAndTokens(
      Admin.id,
      ip,
      userAgent,
      permissions,
    );
  }
}
