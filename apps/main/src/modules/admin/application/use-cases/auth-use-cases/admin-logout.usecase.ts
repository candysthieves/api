import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { JwtAdminRefreshPayload } from '../../../../../core/types/jwt-payload.type.js';
import { AdminSessionsRepository } from '../../../infrastructure/repositories/admin-repositories/admin-sessions.repository.js';

export class AdminLogoutCommand {
  constructor(public readonly payload: JwtAdminRefreshPayload) {}
}

@CommandHandler(AdminLogoutCommand)
export class AdminLogoutUseCase implements ICommandHandler<
  AdminLogoutCommand,
  void
> {
  constructor(private readonly sessionsRepository: AdminSessionsRepository) {}

  async execute({ payload }: AdminLogoutCommand): Promise<void> {
    await this.sessionsRepository.deleteById(payload.sessionId, payload.userId);
  }
}
