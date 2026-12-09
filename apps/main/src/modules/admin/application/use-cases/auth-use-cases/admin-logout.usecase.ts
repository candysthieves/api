import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { JwtAdminRefreshPayload } from '../../../../../core/types/jwt-payload.type.js';
import { SuperAdminSessionsRepository } from '../../../infrastructure/repositories/admin-repositories/admin-sessions.repository.js';

export class SuperAdminLogoutCommand {
  constructor(public readonly payload: JwtAdminRefreshPayload) {}
}

@CommandHandler(SuperAdminLogoutCommand)
export class SuperAdminLogoutUseCase implements ICommandHandler<
  SuperAdminLogoutCommand,
  void
> {
  constructor(
    private readonly sessionsRepository: SuperAdminSessionsRepository,
  ) {}

  async execute({ payload }: SuperAdminLogoutCommand): Promise<void> {
    await this.sessionsRepository.deleteById(payload.sessionId, payload.adminId);
  }
}
