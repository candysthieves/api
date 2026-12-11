import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/prisma/prisma.service.js';
import type { BanReasonViewType } from '../../../api/view-types/ban-reason-view.type.js';

@Injectable()
export class BanReasonsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async findAll(): Promise<BanReasonViewType[]> {
    return this.prismaService.banReason.findMany({
      orderBy: { id: 'asc' },
      select: {
        id: true,
        code: true,
        name: true,
      },
    });
  }
}
