import { applyDecorators } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PermissionViewType } from '../../../modules/admin/api/view-types/permission-view.type.js';

export function ApiGetPermissions() {
  return applyDecorators(
    ApiBearerAuth('accessToken'),
    ApiOperation({
      summary: 'Get all available admin permissions',
      description: 'Requires roles:manage or X permission in the access token.',
    }),
    ApiOkResponse({
      type: PermissionViewType,
      isArray: true,
      description: 'List of available permissions.',
    }),
    ApiUnauthorizedResponse({
      description:
        'Access token is missing or expired, or the caller no longer exists.',
    }),
    ApiForbiddenResponse({
      description: 'The caller does not have required permissions.',
    }),
    ApiResponse({ status: 498, description: 'Invalid access token.' }),
  );
}
