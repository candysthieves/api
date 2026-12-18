jest.mock('../../infrastructure/repositories/admin-repositories/admins.repository.js', () => ({
  AdminsRepository: jest.fn(),
}));
jest.mock('../../infrastructure/repositories/admin-repositories/admin-permissions.repository.js', () => ({
  AdminPermissionsRepository: jest.fn(),
}));

import {
  AddModeratorPermissionsCommand,
  AddModeratorPermissionsUseCase,
} from './add-moderator-permissions.usecase.js';

describe('AddModeratorPermissionsUseCase', () => {
  const adminsRepository = {
    findById: jest.fn(),
  };
  const permissionsRepository = {
    findByCodes: jest.fn(),
    replaceForAdminUser: jest.fn(),
  };

  let useCase: AddModeratorPermissionsUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new AddModeratorPermissionsUseCase(
      adminsRepository as never,
      permissionsRepository as never,
    );
  });

  it('replaces moderator permissions with provided permission ids', async () => {
    adminsRepository.findById.mockResolvedValue({ id: 7 });
    permissionsRepository.findByCodes.mockResolvedValue([
      { id: 1, code: 'users:read' },
      { id: 2, code: 'posts:read' },
    ]);

    await useCase.execute(
      new AddModeratorPermissionsCommand(7, ['users:read', 'posts:read']),
    );

    expect(permissionsRepository.findByCodes).toHaveBeenCalledWith([
      'users:read',
      'posts:read',
    ]);
    expect(permissionsRepository.replaceForAdminUser).toHaveBeenCalledWith(7, [
      1, 2,
    ]);
  });

  it('clears all permissions when empty array is provided', async () => {
    adminsRepository.findById.mockResolvedValue({ id: 7 });

    await useCase.execute(new AddModeratorPermissionsCommand(7, []));

    expect(permissionsRepository.findByCodes).not.toHaveBeenCalled();
    expect(permissionsRepository.replaceForAdminUser).toHaveBeenCalledWith(
      7,
      [],
    );
  });

  it('throws when X permission is included', async () => {
    await expect(
      useCase.execute(new AddModeratorPermissionsCommand(7, ['X'])),
    ).rejects.toThrow();
    expect(adminsRepository.findById).not.toHaveBeenCalled();
  });

  it('throws when moderator is not found', async () => {
    adminsRepository.findById.mockResolvedValue(null);

    await expect(
      useCase.execute(new AddModeratorPermissionsCommand(999, ['users:read'])),
    ).rejects.toThrow();
  });

  it('throws when any permission code does not exist', async () => {
    adminsRepository.findById.mockResolvedValue({ id: 7 });
    permissionsRepository.findByCodes.mockResolvedValue([
      { id: 1, code: 'users:read' },
    ]);

    await expect(
      useCase.execute(
        new AddModeratorPermissionsCommand(7, ['users:read', 'unknown:perm']),
      ),
    ).rejects.toThrow();
    expect(permissionsRepository.replaceForAdminUser).not.toHaveBeenCalled();
  });
});
