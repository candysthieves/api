import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { UsersQueryRepository } from '../../../../user-accounts/infrastructure/repositories/user-repositories/users.query.repository.js';
import { UsersMapper } from '../../../../user-accounts/api/mappers/users.mapper.js';
import type { UsersPageModel } from '../../../api/models/users-page.model.js';
import { validatePagination } from '../../helpers/validate-pagination.helper.js';
import {
  SortDirection,
  UserSortBy,
} from '../../../api/models/user-sort.enum.js';

export class GetUsersForGraphQLQuery {
  constructor(
    public readonly page: number = 1,
    public readonly pageSize: number = 8,
    public readonly searchByUsername?: string,
    public readonly sortBy: UserSortBy = UserSortBy.CREATED_AT,
    public readonly sortDirection: SortDirection = SortDirection.DESC,
    public readonly isBanned?: boolean,
  ) {}
}

@QueryHandler(GetUsersForGraphQLQuery)
export class GetUsersForGraphQLQueryHandler implements IQueryHandler<
  GetUsersForGraphQLQuery,
  UsersPageModel
> {
  constructor(private readonly usersQueryRepository: UsersQueryRepository) {}

  async execute({
    page,
    pageSize,
    searchByUsername,
    sortBy,
    sortDirection,
    isBanned,
  }: GetUsersForGraphQLQuery): Promise<UsersPageModel> {
    validatePagination(page, pageSize);
    const { users, totalCount } = await this.usersQueryRepository.findUsers(
      page,
      pageSize,
      searchByUsername,
      sortBy,
      sortDirection,
      isBanned,
    );
    return {
      items: users.map((user) => UsersMapper.toGraphQLUserModel(user)),
      totalCount,
      totalPages: Math.ceil(totalCount / pageSize),
      page,
      pageSize,
    };
  }
}
