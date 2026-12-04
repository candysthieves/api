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
    private readonly superAdminsRepository: SuperAdminsRepository,
    private readonly superAdminAuthSessionService: SuperAdminAuthSessionService,
  ) {}

  async execute({
    dto,
    ip,
    userAgent,
  }: SuperAdminLoginCommand): Promise<AccessAndRefreshTokensType> {
    const superAdmin = await this.superAdminsRepository.findByEmail(dto.email);

    if (!superAdmin) {
      DomainExceptions.unauthorized(
        ErrorStatus.SUPER_ADMIN_INVALID_CREDENTIALS,
        'credentials',
        'Invalid email or password',
      );
    }

    const isPasswordCorrect = await this.hashAdapter.compare(
      dto.password,
      superAdmin.password,
    );

    if (!isPasswordCorrect) {
      DomainExceptions.unauthorized(
        ErrorStatus.SUPER_ADMIN_INVALID_CREDENTIALS,
        'credentials',
        'Invalid email or password',
      );
    }

    return this.superAdminAuthSessionService.createSessionAndTokens(
      superAdmin.id,
      ip,
      userAgent,
    );
  }
}
