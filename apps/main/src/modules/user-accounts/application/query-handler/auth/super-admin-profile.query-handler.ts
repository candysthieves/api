import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { SuperAdminsRepository } from '../../../infrastructure/repositories/super-admin-repositories/super-admins.repository.js';
import { AuthMapper } from '../../../api/mappers/auth.mapper.js';
import { SuperAdminProfileViewType } from '../../../api/view-types/auth/profile-view.type.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';

export class SuperAdminProfileQuery {
  constructor(public readonly superAdminId: number) {}
}

@QueryHandler(SuperAdminProfileQuery)
export class SuperAdminProfileQueryHandler implements IQueryHandler<
  SuperAdminProfileQuery,
  SuperAdminProfileViewType
> {
  constructor(private readonly superAdminsRepository: SuperAdminsRepository) {}

  async execute({
    superAdminId,
  }: SuperAdminProfileQuery): Promise<SuperAdminProfileViewType> {
    const superAdmin = await this.superAdminsRepository.findById(superAdminId);
    if (!superAdmin) {
      DomainExceptions.unauthorized(
        ErrorStatus.SUPER_ADMIN_INVALID_CREDENTIALS,
        'superAdmin',
        'Super admin not found',
      );
    }

    return AuthMapper.toSuperAdminProfileView(superAdmin);
  }
}
