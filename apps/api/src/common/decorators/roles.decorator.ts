import { SetMetadata } from '@nestjs/common';
import { RoleName } from '@quarrybooks/shared';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: (RoleName | string)[]) => SetMetadata(ROLES_KEY, roles);
