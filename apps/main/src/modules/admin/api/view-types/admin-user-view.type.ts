import { ApiProperty } from '@nestjs/swagger';

export enum AdminUserStatus {
  ADMIN = 'ADMIN',
  MODERATOR = 'MODERATOR',
}

export class AdminUserViewType {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'admin@example.com' })
  email!: string;

  @ApiProperty({ enum: AdminUserStatus, example: AdminUserStatus.ADMIN })
  status!: AdminUserStatus;

  @ApiProperty({ type: [String], example: ['users:read', 'posts:read'] })
  permissions!: string[];

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  createdAt!: Date;

  @ApiProperty({ example: '2026-01-01T00:00:00.000Z' })
  updatedAt!: Date;
}
