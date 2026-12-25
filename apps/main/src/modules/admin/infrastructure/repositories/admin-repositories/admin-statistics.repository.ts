import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../infrastructure/prisma/prisma.service.js';
import type { AdminStatisticsPointViewType } from '../../../api/view-types/admin-statistics-view.type.js';

@Injectable()
export class AdminStatisticsRepository {
  constructor(private readonly prisma: PrismaService) {}

  getUsersByDay(from: Date, to: Date): Promise<AdminStatisticsPointViewType[]> {
    return this.prisma.$queryRaw<AdminStatisticsPointViewType[]>`
      SELECT
        TO_CHAR(d.day, 'YYYY-MM-DD') AS date,
        COUNT(u.id)::int AS count
      FROM generate_series(${from}::date, ${to}::date, interval '1 day') AS d(day)
      LEFT JOIN "User" u
        ON u.created_at >= d.day
       AND u.created_at < d.day + interval '1 day'
      GROUP BY d.day
      ORDER BY d.day
    `;
  }
}
