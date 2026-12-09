import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UsersQueryRepository } from '../../../../user-accounts/infrastructure/repositories/user-repositories/users.query.repository.js';
import { UsersMapper } from '../../../../user-accounts/api/mappers/users.mapper.js';
import { UserModel } from '../../../api/models/user.model.js';

export class GetUsersForGraphQLQuery {
  constructor(
    public readonly page: number = 1,
    public readonly pageSize: number = 8,
    public readonly searchByUsername?: string,
  ) {}
}

@QueryHandler(GetUsersForGraphQLQuery)
export class GetUsersForGraphQLQueryHandler implements IQueryHandler<
  GetUsersForGraphQLQuery,
  UserModel[]
> {
  constructor(private readonly usersQueryRepository: UsersQueryRepository) {}

  async execute({
    page,
    pageSize,
    searchByUsername,
  }: GetUsersForGraphQLQuery): Promise<UserModel[]> {
    const users = await this.usersQueryRepository.findMany(
      page,
      pageSize,
      searchByUsername,
    );
    return users.map((u) => UsersMapper.toGraphQLUserModel(u));
  }
}
