import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UsersQueryRepository } from '../../../../user-accounts/infrastructure/repositories/user-repositories/users.query.repository.js';
import { UsersMapper } from '../../../../user-accounts/api/mappers/users.mapper.js';
import { UserModel } from '../../../api/models/user.model.js';

export class GetUserForGraphQLQuery {
  constructor(public readonly userId: number) {}
}

@QueryHandler(GetUserForGraphQLQuery)
export class GetUserForGraphQLQueryHandler
  implements IQueryHandler<GetUserForGraphQLQuery, UserModel | null>
{
  constructor(private readonly usersQueryRepository: UsersQueryRepository) {}

  async execute({ userId }: GetUserForGraphQLQuery): Promise<UserModel | null> {
    const user = await this.usersQueryRepository.findById(userId);
    if (!user) {
      return null;
    }
    return UsersMapper.toGraphQLUserModel(user);
  }
}
