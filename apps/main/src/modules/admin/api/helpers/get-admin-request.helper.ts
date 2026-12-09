import { ExecutionContext } from '@nestjs/common';
import { GqlContextType, GqlExecutionContext } from '@nestjs/graphql';
import { RequestWithAdmin } from '../../../../core/types/request-with-user.type.js';

export function getAdminRequest(context: ExecutionContext): RequestWithAdmin {
  if (context.getType<GqlContextType>() === 'graphql') {
    return GqlExecutionContext.create(context).getContext<{
      req: RequestWithAdmin;
    }>().req;
  }

  return context.switchToHttp().getRequest<RequestWithAdmin>();
}
