import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { SuperAdminsRepository } from '../../../infrastructure/repositories/admin-repositories/admins.repository.js';
import { AuthMapper } from '../../../../user-accounts/api/mappers/auth.mapper.js';
import { SuperAdminProfileViewType } from '../../../../user-accounts/api/view-types/auth/profile-view.type.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';

export class SuperAdminProfileQuery {
  constructor(public readonly AdminId: number) {}
}

@QueryHandler(SuperAdminProfileQuery)
export class SuperAdminProfileQueryHandler implements IQueryHandler<
  SuperAdminProfileQuery,
  SuperAdminProfileViewType
> {
  constructor(private readonly SuperAdminsRepository: SuperAdminsRepository) {}

  async execute({
    AdminId,
  }: SuperAdminProfileQuery): Promise<SuperAdminProfileViewType> {
    const Admin = await this.SuperAdminsRepository.findById(AdminId);
    if (!Admin) {
      DomainExceptions.unauthorized(
        ErrorStatus.SUPER_ADMIN_INVALID_CREDENTIALS,
        'Admin',
        'Super admin not found',
      );
    }

    return AuthMapper.toSuperAdminProfileView(Admin);
  }
}
