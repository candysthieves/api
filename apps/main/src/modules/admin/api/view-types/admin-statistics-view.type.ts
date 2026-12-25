import { ApiProperty } from '@nestjs/swagger';

export class AdminStatisticsPointViewType {
  @ApiProperty({ example: '2026-12-01' })
  date: string;

  @ApiProperty({ example: 120 })
  count: number;
}

export class AdminStatisticsViewType {
  @ApiProperty({ type: [AdminStatisticsPointViewType] })
  current: AdminStatisticsPointViewType[];

  @ApiProperty({ type: [AdminStatisticsPointViewType] })
  previous: AdminStatisticsPointViewType[];
}
