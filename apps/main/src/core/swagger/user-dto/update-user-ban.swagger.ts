import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBasicAuth,
  ApiBody,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UpdateUserBanDto } from '../../../modules/user-accounts/api/dto/users/update-user-ban.dto.js';

export function ApiUpdateUserBan() {
  return applyDecorators(
    ApiBasicAuth('adminBasic'),
    ApiOperation({ summary: 'Update the user isBanned flag' }),
    ApiParam({ name: 'userId', type: Number, example: 42 }),
    ApiBody({ type: UpdateUserBanDto }),
    ApiNoContentResponse({ description: 'User ban flag updated' }),
    ApiBadRequestResponse({ description: 'Invalid user ID or isBanned value' }),
    ApiNotFoundResponse({ description: 'User not found' }),
    ApiUnauthorizedResponse({
      description: 'Administrator credentials required',
    }),
  );
}
