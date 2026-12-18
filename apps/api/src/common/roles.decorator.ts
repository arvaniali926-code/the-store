import { SetMetadata } from '@nestjs/common';
import { AdminRole } from '@prisma/client';

export const REQUIRED_ROLES_KEY = 'required_admin_roles';
export const RequireRoles = (...roles: AdminRole[]) => SetMetadata(REQUIRED_ROLES_KEY, roles);
