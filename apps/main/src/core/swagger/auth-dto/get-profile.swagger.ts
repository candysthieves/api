import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

export function ApiGetProfile() {
  return applyDecorators(
    ApiBearerAuth('accessToken'),
    ApiOperation({
      summary: 'Get current user profile',
    }),
    ApiOkResponse({
      description: 'Success',
      schema: {
        type: 'object',
        required: [
          'id',
          'email',
          'username',
          'isEmailConfirmed',
          'subscription_type',
          'role',
        ],
        properties: {
          id: { type: 'string' },
          email: { type: 'string' },
          username: { type: 'string' },
          firstName: { type: 'string', nullable: true },
          lastName: { type: 'string', nullable: true },
          isEmailConfirmed: { type: 'boolean' },
          subscription_type: {
            type: 'string',
            enum: ['Personal', 'Business'],
            example: 'Personal',
          },
          role: { type: 'string', enum: ['user'], example: 'user' },
        },
      },
    }),
    ApiUnauthorizedResponse({
      description: 'Unauthorized',
    }),
    ApiResponse({ status: 498, description: 'Invalid access token' }),
  );
}
