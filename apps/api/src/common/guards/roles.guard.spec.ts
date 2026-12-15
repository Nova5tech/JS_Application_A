import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';
import { RoleName, UserProfileDto } from '@quarrybooks/shared';

describe('RolesGuard (RBAC Authorization Verification)', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  const createMockContext = (user?: Partial<UserProfileDto>): ExecutionContext => {
    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user })
      })
    } as unknown as ExecutionContext;
  };

  it('should allow access if no roles or permissions are required', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const context = createMockContext({ username: 'operator' });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('should throw ForbiddenException if user is not authenticated', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === 'roles') return [RoleName.ACCOUNTANT];
      return undefined;
    });
    const context = createMockContext(undefined);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('should always allow Super Admin access to any endpoint', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === 'roles') return [RoleName.ACCOUNTANT];
      return undefined;
    });
    const context = createMockContext({
      username: 'admin',
      roles: [RoleName.SUPER_ADMIN],
      permissions: []
    });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow user with matching role', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === 'roles') return [RoleName.ACCOUNTANT];
      return undefined;
    });

    const context = createMockContext({
      username: 'accountant',
      roles: [RoleName.ACCOUNTANT],
      permissions: ['accounts:view']
    });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('should block user missing required role', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === 'roles') return [RoleName.ACCOUNTANT];
      return undefined;
    });

    const context = createMockContext({
      username: 'billing_op',
      roles: [RoleName.BILLING_OPERATOR],
      permissions: ['sales:add']
    });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('should verify required granular action permissions', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === 'permissions') return ['production:approve'];
      return undefined;
    });

    const contextWithoutPermission = createMockContext({
      username: 'store_keeper',
      roles: [RoleName.STORE_KEEPER],
      permissions: ['production:view', 'production:add']
    });

    expect(() => guard.canActivate(contextWithoutPermission)).toThrow(ForbiddenException);

    const contextWithPermission = createMockContext({
      username: 'admin',
      roles: [RoleName.SUPER_ADMIN],
      permissions: ['production:approve']
    });

    expect(guard.canActivate(contextWithPermission)).toBe(true);
  });
});
