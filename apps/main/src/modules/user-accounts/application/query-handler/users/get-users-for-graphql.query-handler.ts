import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UsersQueryRepository } from '../../../infrastructure/repositories/user-repositories/users.query.repository.js';
import { UsersMapper } from '../../../api/mappers/users.mapper.js';
import { UserModel } from '../../../api/models/user.model.js';

export class GetUsersForGraphQLQuery {
  constructor(public readonly take: number = 50) {}
}

@QueryHandler(GetUsersForGraphQLQuery)
export class GetUsersForGraphQLQueryHandler
  implements IQueryHandler<GetUsersForGraphQLQuery, UserModel[]>
{
  constructor(private readonly usersQueryRepository: UsersQueryRepository) {}

  async execute({ take }: GetUsersForGraphQLQuery): Promise<UserModel[]> {
    const users = await this.usersQueryRepository.findMany(take);
    return users.map((u) => UsersMapper.toGraphQLUserModel(u));
  }
}
