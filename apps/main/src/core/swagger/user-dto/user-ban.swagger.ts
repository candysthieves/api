import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiBody,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { BanUserDto } from '../../../modules/admin/api/dto/ban-user.dto.js';

function ApiUserBanOperation(
  summary: string,
  noContentDescription: string,
  badRequestDescription: string,
) {
  return applyDecorators(
    ApiBearerAuth('accessToken'),
    ApiOperation({ summary, description: 'Requires users:block or X.' }),
    ApiParam({
      name: 'userId',
      schema: { type: 'integer', minimum: 1, maximum: 2147483647, example: 42 },
    }),
    ApiNoContentResponse({ description: noContentDescription }),
    ApiBadRequestResponse({ description: badRequestDescription }),
    ApiNotFoundResponse({ description: 'User not found' }),
    ApiUnauthorizedResponse({
      description: 'Access token is missing or expired, or admin not found',
    }),
    ApiForbiddenResponse({ description: 'Insufficient permissions' }),
    ApiResponse({ status: 498, description: 'Invalid access token' }),
  );
}

export function ApiBanUser() {
  return applyDecorators(
    ApiUserBanOperation(
      'Ban a user',
      'User banned',
      'Invalid user ID, invalid reason ID, or unknown ban reason',
    ),
    ApiBody({ type: BanUserDto }),
  );
}

export function ApiUnbanUser() {
  return ApiUserBanOperation(
    'Unban a user',
    'User unbanned',
    'Invalid user ID',
  );
}
