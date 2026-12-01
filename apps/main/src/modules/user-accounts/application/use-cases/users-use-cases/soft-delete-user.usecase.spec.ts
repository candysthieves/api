import {
  DomainExceptionCode,
  ErrorStatus,
} from '../../../../../core/exceptions/domain-exception-code.js';
import { UsersRepository } from '../../../infrastructure/repositories/user-repositories/users.repository.js';
import {
  SoftDeleteUserCommand,
  SoftDeleteUserUseCase,
} from './soft-delete-user.usecase.js';

jest.mock(
  '../../../infrastructure/repositories/user-repositories/users.repository.js',
  () => ({
    UsersRepository: jest.fn(),
  }),
);

describe('SoftDeleteUserUseCase', () => {
  const users = {
    softDeleteById: jest.fn(),
    findById: jest.fn(),
  };
  const handler = new SoftDeleteUserUseCase(
    users as unknown as UsersRepository,
  );

  beforeEach(() => jest.resetAllMocks());

  it('successfully marks an existing user as deleted', async () => {
    users.softDeleteById.mockResolvedValue(true);
    await expect(
      handler.execute(new SoftDeleteUserCommand(42)),
    ).resolves.toBeUndefined();
    expect(users.softDeleteById).toHaveBeenCalledWith(42);
    expect(users.findById).not.toHaveBeenCalled();
  });

  it('accepts an already deleted user', async () => {
    users.softDeleteById.mockResolvedValue(false);
    users.findById.mockResolvedValue({
      id: 42,
      deletedAt: new Date(),
    });
    await expect(
      handler.execute(new SoftDeleteUserCommand(42)),
    ).resolves.toBeUndefined();
  });

  it('reports a missing user', async () => {
    users.softDeleteById.mockResolvedValue(false);
    users.findById.mockResolvedValue(null);
    await expect(
      handler.execute(new SoftDeleteUserCommand(42)),
    ).rejects.toMatchObject({
      code: DomainExceptionCode.NotFound,
      errorCode: ErrorStatus.USER_NOT_FOUND,
      errors: [{ field: 'userId', message: 'User not found' }],
    });
  });

  it('propagates storage failures', async () => {
    users.softDeleteById.mockRejectedValue(new Error('Storage unavailable'));
    await expect(
      handler.execute(new SoftDeleteUserCommand(42)),
    ).rejects.toThrow('Storage unavailable');
  });
});
