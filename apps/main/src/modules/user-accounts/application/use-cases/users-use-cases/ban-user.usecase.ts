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
    if (!(await this.users.banReasonExists(reasonId))) {
      DomainExceptions.badRequest(
        ErrorStatus.VALIDATION_ERROR,
        'reasonId',
        'Unknown ban reason',
      );
    }

    if (!(await this.users.updateBanStatus(userId, reasonId))) {
      DomainExceptions.notFound(
        ErrorStatus.USER_NOT_FOUND,
        'userId',
        'User not found',
      );
    }
  }
}
