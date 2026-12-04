import { IsEmail, IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SuperAdminLoginDto {
  @IsEmail(
    {},
    {
      message: 'The email must match the format example@example.com',
    },
  )
  @ApiProperty({
    description: 'Super admin email address.',
    example: 'admin@gmail.com',
    format: 'email',
  })
  email: string;

  @IsString()
  @Length(5, 100)
  @ApiProperty({
    description: 'Super admin password.',
    example: 'admin',
    minLength: 5,
    maxLength: 100,
    format: 'password',
  })
  password: string;
}
