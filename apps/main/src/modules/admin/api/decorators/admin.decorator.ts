import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { getAdminRequest } from '../helpers/get-admin-request.helper.js';

export const Admin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = getAdminRequest(ctx);

    return request.admin ?? null;
  },
);
