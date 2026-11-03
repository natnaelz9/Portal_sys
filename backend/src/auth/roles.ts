import { SetMetadata } from '@nestjs/common';
import { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export type AuthUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  employee: { id: string } | null;
};

export const HR_PROFILE_ROLES: Role[] = [Role.ADMIN, Role.HR];
export const EMPLOYEE_VIEW_ROLES: Role[] = [Role.ADMIN, Role.HR, Role.MANAGER, Role.AUDITOR, Role.STAFF];
