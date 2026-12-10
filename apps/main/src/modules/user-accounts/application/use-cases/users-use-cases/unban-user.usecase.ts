import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UsersRepository } from '../../../infrastructure/repositories/user-repositories/users.repository.js';

export class UnbanUserCommand {
  constructor(public readonly userId: number) {}
}

@CommandHandler(UnbanUserCommand)
export class UnbanUserUseCase implements ICommandHandler<UnbanUserCommand> {
  constructor(private readonly users: UsersRepository) {}

  async execute({ userId }: UnbanUserCommand): Promise<void> {
    await this.users.findByIdOrNotFound(userId);

    await this.users.unbanUser(userId);
  }
}
