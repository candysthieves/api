jest.mock('../../../../../infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class {},
}));

import { jest } from '@jest/globals';
import { AdminUserStatus } from '../../../api/view-types/admin-user-view.type.js';
import type { AdminsRepository } from '../../../infrastructure/repositories/admin-repositories/admins.repository.js';
import {
  GetAdminsQuery,
  GetAdminsQueryHandler,
} from './get-admins.query-handler.js';

describe('GetAdminsQueryHandler', () => {
  const now = new Date('2026-01-01T00:00:00.000Z');
  const mockAdmins = [
    {
      id: 1,
      email: 'admin@example.com',
      password: 'hashed-password',
      permissions: [{ permission: { code: 'X' } }],
      status: AdminUserStatus.ADMIN,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 2,
      email: 'moderator@example.com',
      password: 'hashed-password-2',
      permissions: [
        { permission: { code: 'users:read' } },
        { permission: { code: 'posts:read' } },
      ],
      status: AdminUserStatus.MODERATOR,
      createdAt: now,
      updatedAt: now,
    },
  ];

  let findAllByStatus: jest.Mock<
    (status?: AdminUserStatus) => Promise<typeof mockAdmins>
  >;
  let handler: GetAdminsQueryHandler;

  beforeEach(() => {
    findAllByStatus = jest.fn(async (status?: AdminUserStatus) =>
      status
        ? mockAdmins.filter((admin) => admin.status === status)
        : mockAdmins,
    );

    const adminsRepository = {
      findAllByStatus,
    } as unknown as AdminsRepository;

    handler = new GetAdminsQueryHandler(adminsRepository);
  });

  it('returns all admins and moderators without password when status is omitted', async () => {
    const result = await handler.execute(new GetAdminsQuery());

    expect(findAllByStatus).toHaveBeenCalledWith(undefined);
    expect(result).toEqual([
      {
        id: 1,
        email: 'admin@example.com',
        status: AdminUserStatus.ADMIN,
        permissions: ['X'],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 2,
        email: 'moderator@example.com',
        status: AdminUserStatus.MODERATOR,
        permissions: ['users:read', 'posts:read'],
        createdAt: now,
        updatedAt: now,
      },
    ]);
  });

  it('returns an empty array when no permissions are assigned', async () => {
    findAllByStatus.mockResolvedValueOnce([
      { ...mockAdmins[1], permissions: [] },
    ]);

    const result = await handler.execute(new GetAdminsQuery());

    expect(result[0]?.permissions).toEqual([]);
  });

  it('filters by ADMIN status', async () => {
    const result = await handler.execute(
      new GetAdminsQuery(AdminUserStatus.ADMIN),
    );

    expect(findAllByStatus).toHaveBeenCalledWith(AdminUserStatus.ADMIN);
    expect(result).toHaveLength(1);
    expect(result[0]?.status).toBe(AdminUserStatus.ADMIN);
  });

  it('filters by MODERATOR status', async () => {
    const result = await handler.execute(
      new GetAdminsQuery(AdminUserStatus.MODERATOR),
    );

    expect(findAllByStatus).toHaveBeenCalledWith(AdminUserStatus.MODERATOR);
    expect(result).toHaveLength(1);
    expect(result[0]?.status).toBe(AdminUserStatus.MODERATOR);
  });
});
