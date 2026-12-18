import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { AdminUserStatus } from '../view-types/admin-user-view.type.js';

export class GetAdminsQueryDto {
  @ApiPropertyOptional({
    enum: AdminUserStatus,
    description: 'Фильтр по статусу: ADMIN или MODERATOR',
    example: AdminUserStatus.ADMIN,
  })
  @IsOptional()
  @IsEnum(AdminUserStatus)
  status?: AdminUserStatus;
}
