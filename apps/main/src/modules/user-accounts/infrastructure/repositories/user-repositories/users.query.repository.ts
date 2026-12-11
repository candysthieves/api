import { Injectable } from '@nestjs/common';
import {
  SortDirection,
  UserSortBy,
} from '../../../../admin/api/models/user-sort.enum.js';
import { PrismaService } from '../../../../../infrastructure/prisma/prisma.service.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';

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

  async findMany(
    page: number = 1,
    pageSize: number = 8,
    searchByUsername?: string,
    sortBy: UserSortBy = UserSortBy.CREATED_AT,
    sortDirection: SortDirection = SortDirection.DESC,
  ) {
    const safePage = Math.max(1, page);
    const safePageSize = Math.max(1, pageSize);
    const trimmedSearch = searchByUsername?.trim();

    return this.prismaUser.findMany({
      where: trimmedSearch
        ? {
            username: {
              contains: trimmedSearch,
              mode: 'insensitive',
            },
          }
        : undefined,
      skip: (safePage - 1) * safePageSize,
      take: safePageSize,
      orderBy: { [sortBy]: sortDirection },
    });
  }
}
