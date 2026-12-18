import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DomainExceptions } from '../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../core/exceptions/domain-exception-code.js';
import { AdminsRepository } from '../../infrastructure/repositories/admin-repositories/admins.repository.js';
import { AdminPermissionsRepository } from '../../infrastructure/repositories/admin-repositories/admin-permissions.repository.js';

export class AddModeratorPermissionsCommand {
  constructor(
    public readonly moderatorId: number,
    public readonly permissions: string[],
  ) {}
}

@CommandHandler(AddModeratorPermissionsCommand)
export class AddModeratorPermissionsUseCase implements ICommandHandler<
  AddModeratorPermissionsCommand,
  void
> {
  constructor(
    private readonly adminsRepository: AdminsRepository,
    private readonly permissionsRepository: AdminPermissionsRepository,
  ) {}

  async execute({
    moderatorId,
    permissions,
  }: AddModeratorPermissionsCommand): Promise<void> {
    if (permissions.includes('X')) {
      DomainExceptions.badRequest(
        ErrorStatus.VALIDATION_ERROR,
        'permissions',
        'X cannot be assigned',
      );
    }

    const moderator = await this.adminsRepository.findById(moderatorId);
    if (!moderator) {
      DomainExceptions.notFound(
        ErrorStatus.USER_NOT_FOUND,
        'moderatorId',
        'Moderator account not found',
      );
    }

    const requestedCodes = [...new Set(permissions)];
    const foundPermissions =
      requestedCodes.length > 0
        ? await this.permissionsRepository.findByCodes(requestedCodes)
        : [];
    if (foundPermissions.length !== requestedCodes.length) {
      DomainExceptions.badRequest(
        ErrorStatus.VALIDATION_ERROR,
        'permissions',
        'One or more permission codes do not exist',
      );
    }

    await this.permissionsRepository.replaceForAdminUser(
      moderatorId,
      foundPermissions.map(({ id }) => id),
    );
  }
}
