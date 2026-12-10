import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PermissionViewType } from '../../../api/view-types/permission-view.type.js';
import { AdminPermissionsRepository } from '../../../infrastructure/repositories/admin-repositories/admin-permissions.repository.js';

export class GetPermissionsQuery {}

@QueryHandler(GetPermissionsQuery)
export class GetPermissionsQueryHandler implements IQueryHandler<
  GetPermissionsQuery,
  PermissionViewType[]
> {
  constructor(
    private readonly adminPermissionsRepository: AdminPermissionsRepository,
  ) {}

  async execute(): Promise<PermissionViewType[]> {
    return this.adminPermissionsRepository.findAll();
  }
}
