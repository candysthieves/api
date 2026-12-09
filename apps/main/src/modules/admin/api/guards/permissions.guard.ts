import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DomainExceptions } from '../../../../core/exceptions/domain-exceptions.js';
import { ErrorStatus } from '../../../../core/exceptions/domain-exception-code.js';
import { getAdminRequest } from '../helpers/get-admin-request.helper.js';
import { PERMISSIONS_KEY } from '../decorators/require-permissions.decorator.js';

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = getAdminRequest(context);
    const adminPermissions = request.admin?.permissions ?? [];

    if (adminPermissions.includes('X')) {
      return true;
    }

    const hasAllPermissions = requiredPermissions.every((permission) =>
      adminPermissions.includes(permission),
    );

    if (!hasAllPermissions) {
      DomainExceptions.forbidden(
        ErrorStatus.SESSION_ACCESS_FORBIDDEN,
        'permissions',
        'Insufficient permissions',
      );
    }

    return true;
  }
}
