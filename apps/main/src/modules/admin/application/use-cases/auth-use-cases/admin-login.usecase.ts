import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccessAndRefreshTokensType } from '../../../../../core/types/access-and-refresh-tokens.type.js';
import { AdminLoginDto } from '../../../api/dto/auth/admin-login.dto.js';
import { HashAdapter } from '../../../../../core/adapters/hash.adapter.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { AdminsRepository } from '../../../infrastructure/repositories/admin-repositories/admins.repository.js';
import { AdminAuthSessionService } from '../../services/admin-auth-session.service.js';

export class AdminLoginCommand {
  constructor(
    public readonly dto: AdminLoginDto,
    public readonly ip: string,
    public readonly userAgent: string,
  ) {}
}

@CommandHandler(AdminLoginCommand)
export class AdminLoginUseCase implements ICommandHandler<
  AdminLoginCommand,
  AccessAndRefreshTokensType
> {
  constructor(
    private readonly hashAdapter: HashAdapter,
    private readonly AdminsRepository: AdminsRepository,
    private readonly AdminAuthSessionService: AdminAuthSessionService,
  ) {}

  async execute({
    dto,
    ip,
    userAgent,
  }: AdminLoginCommand): Promise<AccessAndRefreshTokensType> {
    const Admin = await this.AdminsRepository.findByEmailWithPermissions(
      dto.email,
    );

    if (!Admin) {
      DomainExceptions.unauthorized(
        ErrorStatus.ADMIN_INVALID_CREDENTIALS,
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
        ErrorStatus.ADMIN_INVALID_CREDENTIALS,
        'credentials',
        'Invalid email or password',
      );
    }

    const permissions = Admin.permissions.map((p) => p.permission.code);

    return this.AdminAuthSessionService.createSessionAndTokens(
      Admin.id,
      ip,
      userAgent,
      permissions,
    );
  }
}
