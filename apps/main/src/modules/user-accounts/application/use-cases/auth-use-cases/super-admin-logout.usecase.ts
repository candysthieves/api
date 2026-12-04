import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { JwtRefreshPayload } from '../../../../../core/types/jwt-payload.type.js';
import { SuperAdminSessionsRepository } from '../../../infrastructure/repositories/super-admin-repositories/super-admin-sessions.repository.js';

export class SuperAdminLogoutCommand {
  constructor(public readonly payload: JwtRefreshPayload) {}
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
    await this.sessionsRepository.deleteById(payload.sessionId, payload.userId);
  }
}
