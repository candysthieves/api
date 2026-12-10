import { ApiProperty } from '@nestjs/swagger';

export class PermissionViewType {
  @ApiProperty({ example: 1 })
  id: number;

  @ApiProperty({ example: 'roles:manage' })
  code: string;

  @ApiProperty({ example: 'Manage moderator roles and permissions' })
  description: string;
}
