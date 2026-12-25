import { Injectable } from '@nestjs/common';
import {
  SortDirection,
  UserSortBy,
} from '../../../../admin/api/models/user-sort.enum.js';
import { PrismaService } from '../../../../../infrastructure/prisma/prisma.service.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';
import type { Prisma } from '../../../../../generated/prisma/client.js';

@Injectable()
export class UsersQueryRepository {
  private readonly prismaUser: PrismaService['user'];
  constructor(private readonly prisma: PrismaService) {
    this.prismaUser = prisma.user;
  }
  async findByIdOrNotFound(userId: number) {
    const user = await this.prismaUser.findUnique({ where: { id: userId } });

    if (!user) {
      DomainExceptions.notFound(
        ErrorStatus.USER_NOT_FOUND,
        'user',
        'User not found',
      );
    }

    return user;
  }

  async findByIdWithBanReasonOrNotFound(userId: number) {
    const user = await this.prismaUser.findUnique({
      where: { id: userId },
      include: {
        banReason: {
          select: { name: true },
        },
      },
    });

    if (!user) {
      DomainExceptions.notFound(
        ErrorStatus.USER_NOT_FOUND,
        'user',
        'User not found',
      );
    }

    return user;
  }

  async getUsersCount(): Promise<number> {
    return this.prismaUser.count();
  }

  async findById(userId: number) {
    return this.prismaUser.findUnique({ where: { id: userId } });
  }

  async findAvatarPreviewsByIds(userIds: number[]) {
    if (!userIds.length) return [];

    return this.prismaUser.findMany({
      where: { id: { in: userIds } },
      select: { id: true, avatarPreview: true },
    });
  }

  async findUsers(
    page: number,
    pageSize: number,
    searchByUsername: string | undefined,
    sortBy: UserSortBy,
    sortDirection: SortDirection,
    isBanned?: boolean,
  ) {
    const trimmedSearch = searchByUsername?.trim();
    const where: Prisma.UserWhereInput = {};
    if (trimmedSearch) {
      where.username = { contains: trimmedSearch, mode: 'insensitive' };
    }
    if (isBanned !== undefined) {
      where.isBanned = isBanned;
    }
    const [users, totalCount] = await this.prisma.$transaction(
      [
        this.prismaUser.findMany({
          where,
          skip: (page - 1) * pageSize,
          take: pageSize,
          orderBy: [{ [sortBy]: sortDirection }, { id: sortDirection }],
        }),
        this.prismaUser.count({ where }),
      ],
      { isolationLevel: 'RepeatableRead' },
    );

    return { users, totalCount };
  }
}
