import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import { UsersRepository } from '../../../infrastructure/repositories/user-repositories/users.repository.js';

export class UpdateUserBanCommand {
  constructor(
    public readonly userId: number,
    public readonly isBanned: boolean,
  ) {}
}

@CommandHandler(UpdateUserBanCommand)
export class UpdateUserBanUseCase implements ICommandHandler<UpdateUserBanCommand> {
  constructor(private readonly usersRepository: UsersRepository) {}

  async execute({ userId, isBanned }: UpdateUserBanCommand): Promise<void> {
    const updated = await this.usersRepository.updateBanStatus(
      userId,
      isBanned,
    );
    if (!updated) {
      DomainExceptions.notFound(
        ErrorStatus.USER_NOT_FOUND,
        'userId',
        'User not found',
      );
    }
  }
}
