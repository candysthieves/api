import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

export function ApiSuperAdminLogin() {
  return applyDecorators(
    ApiOperation({ summary: 'Log in super admin to the system' }),
    ApiOkResponse({
      description: 'Success',
      schema: {
        type: 'object',
        required: ['accessToken'],
        properties: {
          accessToken: { type: 'string' },
        },
      },
    }),
    ApiBadRequestResponse({ description: 'Request validation failed.' }),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
  );
}

export function ApiSuperAdminRefreshToken() {
  return applyDecorators(
    ApiCookieAuth('refreshToken'),
    ApiOperation({
      summary: 'Generate new pair of access and refresh tokens for super admin',
    }),
    ApiOkResponse({
      description:
        'Returns JWT accessToken in body and JWT refreshToken in cookie',
      schema: {
        type: 'object',
        required: ['accessToken'],
        properties: {
          accessToken: { type: 'string' },
        },
      },
    }),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
    ApiResponse({ status: 498, description: 'Invalid refresh token' }),
  );
}

export function ApiSuperAdminLogout() {
  return applyDecorators(
    ApiCookieAuth('refreshToken'),
    ApiOperation({
      summary: 'Revoke super admin refreshToken session and clear cookie',
    }),
    ApiNoContentResponse({ description: 'No Content' }),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
    ApiResponse({ status: 498, description: 'Invalid refresh token' }),
  );
}

export function ApiSuperAdminMe() {
  return applyDecorators(
    ApiBearerAuth('accessToken'),
    ApiOperation({ summary: 'Get current super admin profile' }),
    ApiOkResponse({
      description: 'Success',
      schema: {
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
    }),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
    ApiResponse({ status: 498, description: 'Invalid access token' }),
  );
}
