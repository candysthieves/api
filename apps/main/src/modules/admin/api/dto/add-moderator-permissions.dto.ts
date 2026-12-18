import { ApiProperty } from '@nestjs/swagger';
import { ArrayUnique, IsArray, IsNotEmpty, IsString } from 'class-validator';

export class AddModeratorPermissionsDto {
  @ApiProperty({
    type: [String],
    example: ['users:read', 'posts:read'],
    uniqueItems: true,
    description:
      'Permission codes to set (replaces all current permissions). X cannot be assigned.',
  })
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  permissions: string[];
}
