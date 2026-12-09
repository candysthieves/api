import { IsEmail, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AdminLoginDto {
  @IsEmail(
    {},
    {
      message: 'The email must match the format example@example.com',
    },
  )
  @ApiProperty({
    description: 'Admin email address.',
    example: 'admin@gmail.com',
    format: 'email',
  })
  email: string;

  @IsString()
  @ApiProperty({
    description: 'Admin password.',
    example: 'admin',
    format: 'password',
  })
  password: string;
}
