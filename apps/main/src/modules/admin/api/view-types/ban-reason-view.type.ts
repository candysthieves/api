import { ApiProperty } from '@nestjs/swagger';

export class BanReasonViewType {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'BAD_BEHAVIOR' })
  code!: string;

  @ApiProperty({ example: 'Bad behavior' })
  name!: string;
}
