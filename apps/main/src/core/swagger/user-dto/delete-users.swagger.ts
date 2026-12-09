import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiServiceUnavailableResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

export function ApiDeleteUser() {
  return applyDecorators(
    ApiBearerAuth('accessToken'),
    ApiOperation({
      summary: 'Delete a user and all related data',
      description: 'Requires the users:delete or X permission.',
    }),
    ApiParam({
      name: 'userId',
      schema: { type: 'integer', minimum: 1, example: 42 },
    }),
    ApiNoContentResponse({ description: 'User and related data deleted' }),
    ApiBadRequestResponse({
      description: 'User ID must be a positive integer',
    }),
    ApiNotFoundResponse({ description: 'User not found' }),
    ApiUnauthorizedResponse({
      description: 'Access token is missing or expired, or admin not found',
    }),
    ApiForbiddenResponse({ description: 'Insufficient permissions' }),
    ApiResponse({ status: 498, description: 'Invalid access token' }),
    ApiServiceUnavailableResponse({
      description: 'Could not delete user media',
    }),
  );
}

export function ApiDeleteAllUsers() {
  return applyDecorators(
    ApiBearerAuth('accessToken'),
    ApiOperation({
      summary: 'Delete all users and all related data',
      description: 'Requires the users:delete or X permission.',
    }),
    ApiNoContentResponse({ description: 'All users and related data deleted' }),
    ApiUnauthorizedResponse({
      description: 'Access token is missing or expired, or admin not found',
    }),
    ApiForbiddenResponse({ description: 'Insufficient permissions' }),
    ApiResponse({ status: 498, description: 'Invalid access token' }),
    ApiServiceUnavailableResponse({
      description: 'Could not delete user media',
    }),
  );
}
