import { jest } from '@jest/globals';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DomainException } from '../../../../core/exceptions/domain-exception.js';
import { PermissionsGuard } from './permissions.guard.js';

describe('PermissionsGuard', () => {
  const createContext = (permissions?: string[]): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      getType: () => 'http',
      switchToHttp: () => ({
        getRequest: () => ({
          admin: permissions ? { userId: 1, permissions } : undefined,
        }),
      }),
    }) as unknown as ExecutionContext;

  it('allows access when no permissions are required', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    expect(guard.canActivate(createContext())).toBe(true);
  });

  it('allows access when admin has "X" permission', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['users:delete']),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    expect(guard.canActivate(createContext(['X']))).toBe(true);
  });

  it('allows access when admin has all required permissions', () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValue(['users:read', 'users:block']),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    expect(
      guard.canActivate(
        createContext(['users:read', 'users:block', 'posts:read']),
      ),
    ).toBe(true);
  });

  it('throws forbidden when admin lacks required permissions', () => {
    const reflector = {
      getAllAndOverride: jest
        .fn()
        .mockReturnValue(['users:read', 'users:delete']),
    } as unknown as Reflector;
    const guard = new PermissionsGuard(reflector);

    expect(() => guard.canActivate(createContext(['users:read']))).toThrow(
      DomainException,
    );
  });
});
