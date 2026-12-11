import { applyDecorators } from '@nestjs/common';
import {
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AdminUserViewType } from '../../../modules/admin/api/view-types/admin-user-view.type.js';

export function ApiGetAdmins() {
  return applyDecorators(
    ApiOperation({
      summary: 'Получить список админов и модераторов с фильтром по статусу',
    }),
    ApiOkResponse({ type: [AdminUserViewType] }),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
    ApiForbiddenResponse({ description: 'Forbidden' }),
  );
}
