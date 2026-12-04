import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { RequestWithMeAuth } from '../../../../core/types/request-with-user.type.js';

export const MeAuth = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<RequestWithMeAuth>();

    return request.meAuth ?? null;
  },
);
