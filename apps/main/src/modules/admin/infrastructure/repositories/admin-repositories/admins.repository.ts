import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/prisma/prisma.service.js';
import type {
  AdminUser,
  Prisma,
} from '../../../../../generated/prisma/client.js';
import { AdminUserStatus } from '../../../api/view-types/admin-user-view.type.js';

export type AdminUserWithPermissions = AdminUser & {
  permissions: { permission: { code: string } }[];
};

@Injectable()
export class AdminsRepository {
  private readonly prismaAdminUser: PrismaService['adminUser'];

  constructor(private readonly prisma: PrismaService) {
    this.prismaAdminUser = prisma.adminUser;
  }

  async findByEmail(email: string): Promise<AdminUser | null> {
    return this.prismaAdminUser.findUnique({ where: { email } });
  }

  async findByEmailWithPermissions(
    email: string,
  ): Promise<AdminUserWithPermissions | null> {
    return this.prismaAdminUser.findUnique({
      where: { email },
      include: {
        permissions: {
          include: {
            permission: {
              select: { code: true },
            },
          },
        },
      },
    });
  }

  async findById(id: number): Promise<AdminUser | null> {
    return this.prismaAdminUser.findUnique({ where: { id } });
  }

  async findByIdWithPermissions(
    id: number,
  ): Promise<AdminUserWithPermissions | null> {
    return this.prismaAdminUser.findUnique({
      where: { id },
      include: {
        permissions: {
          include: {
            permission: {
              select: { code: true },
            },
          },
        },
      },
    });
  }

  async create(data: Prisma.AdminUserCreateInput): Promise<AdminUser> {
    return this.prismaAdminUser.create({ data });
  }

  async findAllByStatus(status?: AdminUserStatus) {
    return this.prismaAdminUser.findMany({
      where:
        status === AdminUserStatus.ADMIN
          ? { permissions: { some: { permission: { code: 'X' } } } }
          : status === AdminUserStatus.MODERATOR
            ? { permissions: { none: { permission: { code: 'X' } } } }
            : undefined,
      select: {
        id: true,
        email: true,
        createdAt: true,
        updatedAt: true,
        permissions: {
          select: { permission: { select: { code: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
