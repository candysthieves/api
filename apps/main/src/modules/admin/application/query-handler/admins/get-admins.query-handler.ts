import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import type { AdminUserStatus } from '../../../../../generated/prisma/enums.js';
import type { AdminUserViewType } from '../../../api/view-types/admin-user-view.type.js';
import { AdminsRepository } from '../../../infrastructure/repositories/admin-repositories/admins.repository.js';

export class GetAdminsQuery {
  constructor(public readonly status?: AdminUserStatus) {}
}

@QueryHandler(GetAdminsQuery)
export class GetAdminsQueryHandler implements IQueryHandler<
  GetAdminsQuery,
  AdminUserViewType[]
> {
  constructor(private readonly adminsRepository: AdminsRepository) {}

  async execute(query: GetAdminsQuery): Promise<AdminUserViewType[]> {
    const admins = await this.adminsRepository.findAllByStatus(query.status);

    return admins.map((admin) => ({
      id: admin.id,
      email: admin.email,
      status: admin.status,
      permissions: admin.permissions.map(({ permission }) => permission.code),
      createdAt: admin.createdAt,
      updatedAt: admin.updatedAt,
    }));
  }
}
