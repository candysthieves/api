import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/prisma/prisma.service.js';
import type {
  Prisma,
  SuperAdminSession,
} from '../../../../../generated/prisma/client.js';

@Injectable()
export class SuperAdminSessionsRepository {
  private readonly prismaSession: PrismaService['superAdminSession'];

  constructor(private readonly prisma: PrismaService) {
    this.prismaSession = prisma.superAdminSession;
  }

  async create(
    sessionData: Prisma.SuperAdminSessionCreateInput,
  ): Promise<SuperAdminSession> {
    return this.prismaSession.create({ data: sessionData });
  }

  async findActiveById(sessionId: string): Promise<SuperAdminSession | null> {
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

  async deleteById(sessionId: string, superAdminId: number): Promise<void> {
    await this.prismaSession.updateMany({
      where: { id: sessionId, superAdminId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
  }
}
