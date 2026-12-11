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
    const requiredPermissions =
      this.reflector.getAllAndOverride<string[]>(PERMISSIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];

    const noPermissionsRequired = requiredPermissions.length === 0;
    if (noPermissionsRequired) {
      return true;
    }

    const request = getAdminRequest(context);
    const adminPermissions = request.admin?.permissions ?? [];

    const hasFullAccess = adminPermissions.includes('X');
    if (hasFullAccess) {
      return true;
    }

    const lacksRequiredPermissions = requiredPermissions.some(
      (permission) => !adminPermissions.includes(permission),
    );

    if (lacksRequiredPermissions) {
      DomainExceptions.forbidden(
        ErrorStatus.INVALID_PERMISSIONS,
        'permissions',
        'Insufficient permissions',
      );
    }

    return true;
  }
}
