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

export function ApiAdminLogin() {
  return applyDecorators(
    ApiOperation({ summary: 'Log in admin to the system' }),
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

export function ApiAdminRefreshToken() {
  return applyDecorators(
    ApiCookieAuth('refreshToken'),
    ApiOperation({
      summary: 'Generate new pair of access and refresh tokens for admin',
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

export function ApiAdminLogout() {
  return applyDecorators(
    ApiCookieAuth('refreshToken'),
    ApiOperation({
      summary: 'Revoke admin refreshToken session and clear cookie',
    }),
    ApiNoContentResponse({ description: 'No Content' }),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
    ApiResponse({ status: 498, description: 'Invalid refresh token' }),
  );
}

export function ApiAdminMe() {
  return applyDecorators(
    ApiBearerAuth('accessToken'),
    ApiOperation({ summary: 'Get current admin profile' }),
    ApiOkResponse({
      description: 'Success',
      schema: {
        type: 'object',
        required: ['id', 'email', 'createdAt', 'permissions'],
        properties: {
          id: { type: 'string' },
          email: { type: 'string' },
          createdAt: { type: 'string', format: 'date-time' },
          permissions: { type: 'array', items: { type: 'string' } },
        },
      },
    }),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
    ApiResponse({ status: 498, description: 'Invalid access token' }),
  );
}
