jest.mock('../../../../../infrastructure/prisma/prisma.service.js', () => ({
  PrismaService: class {},
}));

import { jest } from '@jest/globals';
import { AdminStatisticsType } from '../../../api/dto/get-admin-statistics-query.dto.js';
import type { AdminStatisticsPointViewType } from '../../../api/view-types/admin-statistics-view.type.js';
import type { AdminStatisticsRepository } from '../../../infrastructure/repositories/admin-repositories/admin-statistics.repository.js';
import {
  GetAdminStatisticsQuery,
  GetAdminStatisticsQueryHandler,
} from './get-admin-statistics.query-handler.js';

describe('GetAdminStatisticsQueryHandler', () => {
  let getUsersByDay: jest.Mock<
    (from: Date, to: Date) => Promise<AdminStatisticsPointViewType[]>
  >;
  let handler: GetAdminStatisticsQueryHandler;

  beforeEach(() => {
    getUsersByDay = jest.fn(async () => []);
    const repository = {
      getUsersByDay,
    } as unknown as AdminStatisticsRepository;
    handler = new GetAdminStatisticsQueryHandler(repository);
  });

  it('queries current and previous periods of equal length', async () => {
    const current = [
      { date: '2026-12-01', count: 10 },
      { date: '2026-12-02', count: 0 },
      { date: '2026-12-03', count: 5 },
    ];
    const previous = [
      { date: '2026-11-28', count: 10 },
      { date: '2026-11-29', count: 0 },
      { date: '2026-11-30', count: 5 },
    ];
    getUsersByDay
      .mockResolvedValueOnce(current)
      .mockResolvedValueOnce(previous);

    const result = await handler.execute(
      new GetAdminStatisticsQuery(
        AdminStatisticsType.USERS,
        '2026-12-01',
        '2026-12-03',
      ),
    );

    expect(getUsersByDay).toHaveBeenNthCalledWith(
      1,
      new Date('2026-12-01T00:00:00.000Z'),
      new Date('2026-12-03T00:00:00.000Z'),
    );
    expect(getUsersByDay).toHaveBeenNthCalledWith(
      2,
      new Date('2026-11-28T00:00:00.000Z'),
      new Date('2026-11-30T00:00:00.000Z'),
    );
    expect(result).toEqual({
      current: [
        { date: '2026-12-01', count: 15 },
        { date: '2026-12-02', count: 0 },
        { date: '2026-12-03', count: 8 },
      ],
      previous: [
        { date: '2026-11-28', count: 15 },
        { date: '2026-11-29', count: 0 },
        { date: '2026-11-30', count: 8 },
      ],
    });
  });

  it('rejects when from is after to', async () => {
    await expect(
      handler.execute(
        new GetAdminStatisticsQuery(
          AdminStatisticsType.USERS,
          '2026-12-10',
          '2026-12-05',
        ),
      ),
    ).rejects.toThrow();
    expect(getUsersByDay).not.toHaveBeenCalled();
  });

  it('rejects invalid calendar dates like 2026-02-30', async () => {
    await expect(
      handler.execute(
        new GetAdminStatisticsQuery(
          AdminStatisticsType.USERS,
          '2026-02-30',
          '2026-03-01',
        ),
      ),
    ).rejects.toThrow();
    expect(getUsersByDay).not.toHaveBeenCalled();
  });
});
