import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ErrorStatus } from '../../../../core/exceptions/domain-exception-code.js';
import { DomainExceptions } from '../../../../core/exceptions/domain-exceptions.js';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service.js';

export class UpdateUserVerificationCommand {
  constructor(
    public readonly userId: number,
    public readonly isVerified: boolean,
  ) {}
}

@CommandHandler(UpdateUserVerificationCommand)
export class UpdateUserVerificationUseCase implements ICommandHandler<
  UpdateUserVerificationCommand,
  void
> {
  constructor(private readonly prismaService: PrismaService) {}

  async execute(command: UpdateUserVerificationCommand): Promise<void> {
    const user = await this.prismaService.user.findUnique({
      where: { id: command.userId },
      select: { id: true },
    });

    if (!user) {
      DomainExceptions.notFound(
        ErrorStatus.USER_NOT_FOUND,
        'userId',
        'User not found',
      );
    }

    await this.prismaService.user.update({
      where: { id: command.userId },
      data: { isPavelDurov: command.isVerified },
    });
  }
}
