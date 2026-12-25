import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, Matches } from 'class-validator';

export enum AdminStatisticsType {
  USERS = 'users',
}

const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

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
  @Matches(ISO_DATE_ONLY_REGEX, {
    message: 'from must be a valid date in YYYY-MM-DD format',
  })
  from: string;

  @ApiProperty({
    description: 'Конец периода в формате YYYY-MM-DD (UTC, включительно)',
    example: '2026-12-25',
  })
  @Matches(ISO_DATE_ONLY_REGEX, {
    message: 'to must be a valid date in YYYY-MM-DD format',
  })
  to: string;
}
