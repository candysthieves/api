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
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

export function ApiAddModeratorPermissions() {
  return applyDecorators(
    ApiBearerAuth('accessToken'),
    ApiOperation({
      summary: 'Add permissions to a moderator account',
      description:
        'Requires X in the access token. Status is not used. Existing permissions are preserved. The moderator receives updated permissions on login or refresh.',
    }),
    ApiParam({ name: 'moderatorId', schema: { type: 'integer', minimum: 1 } }),
    ApiNoContentResponse({
      description:
        'Permissions added; previously assigned permissions are skipped.',
    }),
    ApiBadRequestResponse({
      description:
        'Invalid ID or body, unknown permission code, or an attempt to assign X.',
    }),
    ApiUnauthorizedResponse({
      description:
        'Access token is missing or expired, or the caller no longer exists.',
    }),
    ApiForbiddenResponse({
      description: 'The caller does not have permission X.',
    }),
    ApiNotFoundResponse({ description: 'Moderator account not found.' }),
    ApiResponse({ status: 498, description: 'Invalid access token.' }),
  );
}
