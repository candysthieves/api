import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateUserBanDto {
  @ApiProperty({ type: Boolean, example: true })
  @IsBoolean()
  isBanned: boolean;
}
