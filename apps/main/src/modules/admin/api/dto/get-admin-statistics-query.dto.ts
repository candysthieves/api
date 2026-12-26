import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsEnum } from 'class-validator';

export enum AdminStatisticsType {
  USERS = 'users',
}

export class GetAdminStatisticsQueryDto {
  @ApiProperty({
    enum: AdminStatisticsType,
    description: 'Тип метрики статистики',
    example: AdminStatisticsType.USERS,
  })
  @IsEnum(AdminStatisticsType)
  type: AdminStatisticsType;

  @ApiProperty({
    description: 'Начало периода в формате YYYY-MM-DD (UTC, включительно)',
    example: '2026-12-01',
  })
  @IsDateString(
    { strict: true },
    { message: 'from must be a valid date in YYYY-MM-DD format' },
  )
  from: string;

  @ApiProperty({
    description: 'Конец периода в формате YYYY-MM-DD (UTC, включительно)',
    example: '2026-12-25',
  })
  @IsDateString(
    { strict: true },
    { message: 'to must be a valid date in YYYY-MM-DD format' },
  )
  to: string;
}
