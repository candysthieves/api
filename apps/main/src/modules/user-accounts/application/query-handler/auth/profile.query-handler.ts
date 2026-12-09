import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UsersQueryRepository } from '../../../infrastructure/repositories/user-repositories/users.query.repository.js';
import { AuthMapper } from '../../../api/mappers/auth.mapper.js';
import { UserProfileViewType } from '../../../api/view-types/auth/profile-view.type.js';
import { User } from '../../../../../generated/prisma/client.js';

export class ProfileQuery {
  constructor(public readonly userId: number) {}
}

@QueryHandler(ProfileQuery)
export class ProfileQueryHandler implements IQueryHandler<
  ProfileQuery,
  UserProfileViewType
> {
  constructor(private readonly usersQueryRepository: UsersQueryRepository) {}

  async execute({ userId }: ProfileQuery): Promise<UserProfileViewType> {
    const user: User =
      await this.usersQueryRepository.findByIdOrNotFound(userId);

    return AuthMapper.toProfileView(user);
  }
}
