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
      summary: 'Get current user or super admin profile',
    }),
    ApiOkResponse({
      description: 'Success',
      schema: {
        oneOf: [
          {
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
          {
            type: 'object',
            required: ['id', 'email', 'createdAt', 'role'],
            properties: {
              id: { type: 'string' },
              email: { type: 'string' },
              createdAt: { type: 'string', format: 'date-time' },
              role: {
                type: 'string',
                enum: ['super-admin'],
                example: 'super-admin',
              },
            },
          },
        ],
      },
    }),
    ApiUnauthorizedResponse({
      description: 'Unauthorized',
    }),
    ApiResponse({ status: 498, description: 'Invalid access token' }),
  );
}
