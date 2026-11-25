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

/** Module access from Temerachi Coffee Export Management System (10 modules). */
export const Access = {
  suppliersView: [Role.ADMIN, Role.MANAGER, Role.PROCUREMENT],
  suppliersWrite: [Role.ADMIN, Role.PROCUREMENT],
  purchasesView: [Role.ADMIN, Role.MANAGER, Role.PROCUREMENT],
  purchasesWrite: [Role.ADMIN, Role.PROCUREMENT],
  purchaseApprove: [Role.ADMIN, Role.MANAGER],
  warehouseView: [
    Role.ADMIN,
    Role.MANAGER,
    Role.WAREHOUSE,
    Role.QUALITY,
    Role.PROCUREMENT,
    Role.EXPORT,
  ],
  warehouseWrite: [Role.ADMIN, Role.WAREHOUSE],
  qualityView: [Role.ADMIN, Role.MANAGER, Role.QUALITY, Role.DOCUMENTATION],
  qualityWrite: [Role.ADMIN, Role.QUALITY],
  buyersView: [Role.ADMIN, Role.MANAGER, Role.EXPORT],
  buyersWrite: [Role.ADMIN, Role.EXPORT],
  exportView: [Role.ADMIN, Role.MANAGER, Role.EXPORT, Role.DOCUMENTATION],
  exportWrite: [Role.ADMIN, Role.EXPORT],
  documentsView: [Role.ADMIN, Role.MANAGER, Role.DOCUMENTATION, Role.EXPORT],
  documentsWrite: [Role.ADMIN, Role.DOCUMENTATION],
  documentsApprove: [Role.ADMIN, Role.MANAGER],
  financeView: [Role.ADMIN, Role.MANAGER, Role.FINANCE],
  financeWrite: [Role.ADMIN, Role.FINANCE],
  hrView: [Role.ADMIN, Role.MANAGER, Role.HR],
  hrWrite: [Role.ADMIN, Role.HR],
  reports: [Role.ADMIN, Role.MANAGER, Role.FINANCE],
  activityLogs: [Role.ADMIN],
};

export const HR_PROFILE_ROLES: Role[] = Access.hrWrite;
export const EMPLOYEE_VIEW_ROLES: Role[] = Access.hrView;

export const PORTAL_ROLES: Role[] = [
  Role.ADMIN,
  Role.MANAGER,
  Role.PROCUREMENT,
  Role.WAREHOUSE,
  Role.QUALITY,
  Role.EXPORT,
  Role.DOCUMENTATION,
  Role.FINANCE,
  Role.HR,
];
