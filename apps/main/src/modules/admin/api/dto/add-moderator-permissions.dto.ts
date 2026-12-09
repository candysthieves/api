import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsString,
} from 'class-validator';

export class AddModeratorPermissionsDto {
  @ApiProperty({
    type: [String],
    example: ['users:read', 'posts:read'],
    minItems: 1,
    uniqueItems: true,
    description: 'Existing permission codes to add. X cannot be assigned.',
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  permissions: string[];
}
