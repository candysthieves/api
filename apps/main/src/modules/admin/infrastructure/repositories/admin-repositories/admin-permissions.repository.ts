import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/prisma/prisma.service.js';

@Injectable()
export class AdminPermissionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<
    { id: number; code: string; description: string }[]
  > {
    return this.prisma.permission.findMany({
      select: { id: true, code: true, description: true },
      orderBy: { code: 'asc' },
    });
  }

  async findByCodes(codes: string[]): Promise<{ id: number; code: string }[]> {
    return this.prisma.permission.findMany({
      where: { code: { in: codes } },
      select: { id: true, code: true },
    });
  }

  async addToAdminUser(
    adminUserId: number,
    permissionIds: number[],
  ): Promise<void> {
    await this.prisma.adminUserPermission.createMany({
      data: permissionIds.map((permissionId) => ({
        adminUserId,
        permissionId,
      })),
      skipDuplicates: true,
    });
  }

  async replaceForAdminUser(
    adminUserId: number,
    permissionIds: number[],
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.adminUserPermission.deleteMany({
        where: { adminUserId },
      });

      if (permissionIds.length > 0) {
        await tx.adminUserPermission.createMany({
          data: permissionIds.map((permissionId) => ({
            adminUserId,
            permissionId,
          })),
        });
      }
    });
  }
}
