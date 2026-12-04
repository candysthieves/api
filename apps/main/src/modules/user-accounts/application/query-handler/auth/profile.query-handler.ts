import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UsersQueryRepository } from '../../../infrastructure/repositories/user-repositories/users.query.repository.js';
import { SuperAdminsRepository } from '../../../infrastructure/repositories/super-admin-repositories/super-admins.repository.js';
import { AuthMapper } from '../../../api/mappers/auth.mapper.js';
import { ProfileViewType } from '../../../api/view-types/auth/profile-view.type.js';
import { User } from '../../../../../generated/prisma/client.js';
import { type MeJwtPayload } from '../../../../../core/types/jwt-payload.type.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';

export class ProfileQuery {
  constructor(public readonly auth: MeJwtPayload) {}
}

@QueryHandler(ProfileQuery)
export class ProfileQueryHandler implements IQueryHandler<
  ProfileQuery,
  ProfileViewType
> {
  constructor(
    private readonly usersQueryRepository: UsersQueryRepository,
    private readonly superAdminsRepository: SuperAdminsRepository,
  ) {}

  async execute({ auth }: ProfileQuery): Promise<ProfileViewType> {
    if (auth.role === 'super-admin') {
      const superAdmin = await this.superAdminsRepository.findById(
        auth.superAdminId,
      );
      if (!superAdmin) {
        DomainExceptions.unauthorized(
          ErrorStatus.INVALID_CREDENTIALS,
          'superAdmin',
          'Super admin not found',
        );
      }

      return AuthMapper.toSuperAdminProfileView(superAdmin);
    }

    const user: User = await this.usersQueryRepository.findByIdOrNotFound(
      auth.userId,
    );

    return AuthMapper.toProfileView(user);
  }
}
