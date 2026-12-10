import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AdminsRepository } from '../../../infrastructure/repositories/admin-repositories/admins.repository.js';
import { AuthMapper } from '../../../../user-accounts/api/mappers/auth.mapper.js';
import { AdminProfileViewType } from '../../../../user-accounts/api/view-types/auth/profile-view.type.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';

export class AdminProfileQuery {
  constructor(public readonly userId: number) {}
}

@QueryHandler(AdminProfileQuery)
export class AdminProfileQueryHandler implements IQueryHandler<
  AdminProfileQuery,
  AdminProfileViewType
> {
  constructor(private readonly AdminsRepository: AdminsRepository) {}

  async execute({ userId }: AdminProfileQuery): Promise<AdminProfileViewType> {
    const Admin = await this.AdminsRepository.findByIdWithPermissions(userId);
    if (!Admin) {
      DomainExceptions.unauthorized(
        ErrorStatus.ADMIN_INVALID_CREDENTIALS,
        'Admin',
        'Admin not found',
      );
    }

    return AuthMapper.toAdminProfileView(Admin);
  }
}
