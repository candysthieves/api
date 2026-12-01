import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { UsersRepository } from '../../../infrastructure/repositories/user-repositories/users.repository.js';

export class SoftDeleteUserCommand {
  constructor(public readonly userId: number) {}
}

@CommandHandler(SoftDeleteUserCommand)
export class SoftDeleteUserUseCase implements ICommandHandler<SoftDeleteUserCommand> {
  constructor(private readonly users: UsersRepository) {}

  async execute({ userId }: SoftDeleteUserCommand): Promise<void> {
    const deleted = await this.users.softDeleteById(userId);
    if (!deleted) {
      const user = await this.users.findById(userId);
      if (!user) {
        DomainExceptions.notFound(
          ErrorStatus.USER_NOT_FOUND,
          'userId',
          'User not found',
        );
      }
    }
  }
}
