import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { UsersRepository } from '../../../infrastructure/repositories/user-repositories/users.repository.js';

export class BanUserCommand {
  constructor(
    public readonly userId: number,
    public readonly reasonId: number,
  ) {}
}

@CommandHandler(BanUserCommand)
export class BanUserUseCase implements ICommandHandler<BanUserCommand> {
  constructor(private readonly users: UsersRepository) {}

  async execute({ userId, reasonId }: BanUserCommand): Promise<void> {
    await this.users.findByIdOrNotFound(userId);

    const reasonExists = await this.users.banReasonExists(reasonId);
    if (!reasonExists) {
      DomainExceptions.badRequest(
        ErrorStatus.VALIDATION_ERROR,
        'reasonId',
        'Unknown ban reason',
      );
    }

    await this.users.banUser(userId, reasonId);
  }
}
