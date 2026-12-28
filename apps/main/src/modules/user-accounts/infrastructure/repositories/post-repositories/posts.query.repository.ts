import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/prisma/prisma.service.js';
import {
  MediaStatus,
  Prisma,
  type Post,
} from '../../../../../generated/prisma/client.js';
import { PostWithAuthor } from '../../../../../core/types/post-with-author.type.js';
import { DomainExceptions } from '../../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../../core/exceptions/domain-exception-code.js';

@Injectable()
export class PostsQueryRepository {
  private readonly prismaPost: PrismaService['post'];
  constructor(private readonly prisma: PrismaService) {
    this.prismaPost = prisma.post;
  }

  async findByIdOrNotFound(postId: string): Promise<PostWithAuthor> {
    const post = await this.prismaPost.findFirst({
      where: {
        id: postId,
        willBeDeleted: null,
        mediaStatus: MediaStatus.READY,
        images: {
          not: [],
        },
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatarPreview: true,
          },
        },
      },
    });

    if (!post) {
      DomainExceptions.notFound(
        ErrorStatus.POST_NOT_FOUND,
        'postId',
        'Post not found',
      );
    }

    return post;
  }

  async findDeletedByIdOrNotFound(postId: string): Promise<PostWithAuthor> {
    const post = await this.prismaPost.findFirst({
      where: {
        id: postId,
        willBeDeleted: {
          not: null,
        },
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatarPreview: true,
          },
        },
      },
    });

    if (!post) {
      DomainExceptions.notFound(
        ErrorStatus.POST_NOT_FOUND,
        'postId',
        'Post not found',
      );
    }

    return post;
  }

  async countPostsByUserId(userId: number): Promise<number> {
    return this.prismaPost.count({ where: { userId: userId } });
  }

  async findPostsByUserIdAndCursor(
    userId: number,
    cursor: string | undefined,
    limit: number,
  ): Promise<PostWithAuthor[]> {
    return this.prismaPost.findMany({
      where: {
        userId,
        willBeDeleted: null,
        images: {
          not: [],
        },
        ...(cursor && {
          createdAt: {
            lt: new Date(cursor),
          },
        }),
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatarPreview: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },

      take: limit + 1,
    });
  }

  async findDeletedPostsByUserIdAndCursor(
    userId: number,
    cursor: string | undefined,
    limit: number,
  ): Promise<PostWithAuthor[]> {
    return this.prismaPost.findMany({
      where: {
        userId,
        willBeDeleted: {
          not: null,
        },
        ...(cursor && {
          createdAt: {
            lt: new Date(cursor),
          },
        }),
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatarPreview: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit + 1,
    });
  }

  async findPostsByCursor(
    cursor: string | undefined,
    limit: number,
  ): Promise<PostWithAuthor[]> {
    return this.prisma.post.findMany({
      where: {
        willBeDeleted: null,
        images: {
          not: [],
        },
        ...(cursor && {
          createdAt: {
            lt: new Date(cursor),
          },
        }),
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: limit + 1,
      include: {
        user: {
          select: {
            id: true,
            username: true,
            avatarPreview: true,
          },
        },
      },
    });
  }

  async findPostPagesByUserIds(
    userIds: number[],
    page: number,
    pageSize: number,
    sortBy: 'description' | 'userId' | 'createdAt',
    sortDirection: 'asc' | 'desc',
  ) {
    if (userIds.length === 0) return [];

    const columns = {
      description: Prisma.sql`description`,
      userId: Prisma.sql`user_id`,
      createdAt: Prisma.sql`created_at`,
    };
    const column = columns[sortBy];
    const direction =
      sortDirection === 'asc' ? Prisma.sql`ASC` : Prisma.sql`DESC`;
    const offset = BigInt(page - 1) * BigInt(pageSize);
    const end = offset + BigInt(pageSize);

    return this.prisma.$queryRaw<
      Pick<
        Post,
        | 'id'
        | 'description'
        | 'images'
        | 'preview'
        | 'userId'
        | 'createdAt'
        | 'updatedAt'
      >[]
    >`
      WITH ranked_posts AS (
        SELECT id, description, images, preview, user_id, created_at, updated_at,
               ROW_NUMBER() OVER (
                 PARTITION BY user_id ORDER BY ${column} ${direction}, id ${direction}
               ) AS position
        FROM "Post"
        WHERE user_id IN (${Prisma.join(userIds)}) AND will_be_deleted IS NULL
      )
      SELECT id, description, images, preview, user_id AS "userId",
             created_at AS "createdAt", updated_at AS "updatedAt"
      FROM ranked_posts
      WHERE position > ${offset} AND position <= ${end}
      ORDER BY user_id, position
    `;
  }

  async countPostsByUserIds(userIds: number[]): Promise<Map<number, number>> {
    const counts = new Map<number, number>();
    if (userIds.length === 0) return counts;

    const grouped = await this.prismaPost.groupBy({
      by: ['userId'],
      where: {
        userId: { in: userIds },
        willBeDeleted: null,
      },
      _count: {
        _all: true,
      },
    });

    for (const row of grouped) {
      counts.set(row.userId, row._count._all);
    }

    return counts;
  }

  async findManyForGraphQL(
    page: number = 1,
    pageSize: number = 8,
    sortBy: 'description' | 'userId' | 'createdAt' = 'createdAt',
    sortDirection: 'asc' | 'desc' = 'desc',
    searchByUsername?: string,
  ) {
    const safePage = Math.max(1, page);
    const safePageSize = Math.max(1, pageSize);
    const where: Prisma.PostWhereInput = {
      willBeDeleted: null,
      ...(searchByUsername && {
        user: {
          username: {
            contains: searchByUsername,
            mode: 'insensitive',
          },
        },
      }),
    };

    const [items, totalCount] = await Promise.all([
      this.prismaPost.findMany({
        where,
        include: {
          user: {
            select: {
              id: true,
              username: true,
              avatarPreview: true,
              isBanned: true,
            },
          },
        },
        orderBy: {
          [sortBy]: sortDirection,
        },
        skip: (safePage - 1) * safePageSize,
        take: safePageSize,
      }),
      this.prismaPost.count({ where }),
    ]);

    return { items, totalCount };
  }
}
