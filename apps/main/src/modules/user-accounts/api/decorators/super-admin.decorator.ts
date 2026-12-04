import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RequestWithSuperAdmin } from '../../../../core/types/request-with-user.type.js';

export const SuperAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithSuperAdmin>();

    return request.superAdmin ?? null;
  },
);
