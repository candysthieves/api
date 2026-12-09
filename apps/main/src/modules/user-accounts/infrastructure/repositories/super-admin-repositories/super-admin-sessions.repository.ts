import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/prisma/prisma.service.js';
import type {
  AdminSession,
  Prisma,
} from '../../../../../generated/prisma/client.js';

@Injectable()
export class SuperAdminSessionsRepository {
  private readonly prismaSession: PrismaService['adminSession'];

  constructor(private readonly prisma: PrismaService) {
    this.prismaSession = prisma.adminSession;
  }

  async create(
    sessionData: Prisma.AdminSessionCreateInput,
  ): Promise<AdminSession> {
    return this.prismaSession.create({ data: sessionData });
  }

  async findActiveById(sessionId: string): Promise<AdminSession | null> {
    return this.prismaSession.findFirst({
      where: {
        id: sessionId,
        expiresAt: { gt: new Date() },
        deletedAt: null,
      },
    });
  }

  async updateTokenDates(
    sessionId: string,
    issuedAt: Date,
    expiresAt: Date,
  ): Promise<boolean> {
    const { count } = await this.prismaSession.updateMany({
      where: {
        id: sessionId,
        deletedAt: null,
        expiresAt: { gt: new Date() },
      },
      data: { issuedAt, expiresAt },
    });

    return count === 1;
  }

  async deleteById(sessionId: string, AdminId: number): Promise<void> {
    await this.prismaSession.updateMany({
      where: { id: sessionId, adminUserId: AdminId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
  }
}
