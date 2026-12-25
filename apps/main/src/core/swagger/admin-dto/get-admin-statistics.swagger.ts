import { applyDecorators } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AdminStatisticsViewType } from '../../../modules/admin/api/view-types/admin-statistics-view.type.js';

export function ApiGetAdminStatistics() {
  return applyDecorators(
    ApiOperation({
      summary: 'Получить статистику регистраций пользователей',
    }),
    ApiOkResponse({ type: AdminStatisticsViewType }),
    ApiBadRequestResponse({ description: 'Invalid query parameters or dates' }),
    ApiUnauthorizedResponse({ description: 'Unauthorized' }),
    ApiForbiddenResponse({ description: 'Forbidden' }),
  );
}
