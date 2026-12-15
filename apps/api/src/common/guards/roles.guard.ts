import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { UserProfileDto, RoleName } from '@quarrybooks/shared';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<(RoleName | string)[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()]
    );

    const requiredPermissions = this.reflector.getAllAndOverride<string[]>(
      PERMISSIONS_KEY,
      [context.getHandler(), context.getClass()]
    );

    // If endpoint has no role or permission requirement, allow
    if (!requiredRoles && !requiredPermissions) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user: UserProfileDto = request.user;

    if (!user) {
      throw new ForbiddenException('Access denied: unauthenticated user context');
    }

    // Super Admin has universal access
    if (user.roles?.includes(RoleName.SUPER_ADMIN)) {
      return true;
    }

    // Role check
    if (requiredRoles && requiredRoles.length > 0) {
      const hasRole = requiredRoles.some((role) => user.roles?.includes(role));
      if (!hasRole) {
        throw new ForbiddenException(
          `Access denied: required role (${requiredRoles.join(', ')}) missing`
        );
      }
    }

    // Permission check
    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasPermission = requiredPermissions.every((perm) =>
        user.permissions?.includes(perm)
      );
      if (!hasPermission) {
        throw new ForbiddenException(
          `Access denied: required permission (${requiredPermissions.join(', ')}) missing`
        );
      }
    }

    return true;
  }
}
