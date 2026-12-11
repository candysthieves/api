import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateUserVerificationDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  isVerified!: boolean;
}
