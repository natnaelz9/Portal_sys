export type AppRole =
  | 'ADMIN'
  | 'MANAGER'
  | 'PROCUREMENT'
  | 'WAREHOUSE'
  | 'QUALITY'
  | 'EXPORT'
  | 'FINANCE'
  | 'HR'
  | 'AUDITOR';

export const ROLE_LABELS: Record<AppRole, string> = {
  ADMIN: 'System administrator',
  MANAGER: 'General manager',
  PROCUREMENT: 'Purchasing officer',
  WAREHOUSE: 'Warehouse keeper',
  QUALITY: 'Quality officer',
  EXPORT: 'Export officer',
  FINANCE: 'Finance officer',
  HR: 'HR officer',
  AUDITOR: 'Auditor',
};

export const DEMO_ACCOUNTS: {
  role: AppRole;
  email: string;
  password: string;
  fullName: string;
  title: string;
}[] = [
  { role: 'ADMIN', email: 'admin@temerachi.com', password: 'Admin123!', fullName: 'System Administrator', title: 'Users, all modules, activity logs' },
  { role: 'MANAGER', email: 'manager@temerachi.com', password: 'Manager123!', fullName: 'Tigist Bekele', title: 'Approvals, dashboard, and reports' },
  { role: 'PROCUREMENT', email: 'procurement@temerachi.com', password: 'Procure123!', fullName: 'Selam Tesfaye', title: 'Suppliers and purchasing' },
  { role: 'WAREHOUSE', email: 'warehouse@temerachi.com', password: 'Warehouse123!', fullName: 'Dawit Haile', title: 'Lots, bags, and stock' },
  { role: 'QUALITY', email: 'quality@temerachi.com', password: 'Quality123!', fullName: 'Hiwot Alemu', title: 'Cupping and certificates' },
  { role: 'EXPORT', email: 'export@temerachi.com', password: 'Export123!', fullName: 'Yonas Mekonnen', title: 'Buyers, orders, and documents' },
  { role: 'FINANCE', email: 'finance@temerachi.com', password: 'Finance123!', fullName: 'Meron Girma', title: 'Invoices, cash, and P&L' },
  { role: 'HR', email: 'hr@temerachi.com', password: 'Hr123!', fullName: 'Bethlehem Tadesse', title: 'Staff profiles and payroll' },
  { role: 'AUDITOR', email: 'auditor@temerachi.com', password: 'Auditor123!', fullName: 'Abel Kebede', title: 'Read-only review of every module' },
];

export const ROLE_HOME = '/workspace';

export function normalizeRole(value: string | undefined | null): AppRole | null {
  if (value === 'STAFF') return 'AUDITOR';
  if (value && DEMO_ACCOUNTS.some((a) => a.role === value)) return value as AppRole;
  return null;
}

export function isAppRole(value: string | undefined | null): value is AppRole {
  return Boolean(normalizeRole(value));
}

const ALL: AppRole[] = DEMO_ACCOUNTS.map((a) => a.role);
const AUDIT: AppRole[] = ['ADMIN', 'MANAGER', 'AUDITOR'];

export type NavItem = {
  href: string;
  label: string;
  roles: AppRole[];
};

export const NAV_ITEMS: NavItem[] = [
  { href: '/workspace', label: 'My workspace', roles: ALL },
  { href: '/profile', label: 'My profile', roles: ALL },
  { href: '/users', label: 'User accounts', roles: ['ADMIN'] },
  { href: '/dashboard', label: 'Executive dashboard', roles: ['ADMIN', 'MANAGER', 'AUDITOR'] },
  { href: '/suppliers', label: 'Suppliers & Farmers', roles: [...AUDIT, 'PROCUREMENT'] },
  { href: '/purchases', label: 'Purchasing', roles: [...AUDIT, 'PROCUREMENT'] },
  { href: '/inventory', label: 'Warehouse', roles: [...AUDIT, 'WAREHOUSE', 'QUALITY'] },
  { href: '/quality', label: 'Quality Control', roles: [...AUDIT, 'QUALITY'] },
  { href: '/buyers', label: 'International Buyers', roles: [...AUDIT, 'EXPORT'] },
  { href: '/export-orders', label: 'Export Orders', roles: [...AUDIT, 'EXPORT'] },
  { href: '/documents', label: 'Export Documents', roles: [...AUDIT, 'EXPORT'] },
  { href: '/finance', label: 'Finance', roles: [...AUDIT, 'FINANCE'] },
  { href: '/employees', label: 'Employees', roles: ['ADMIN', 'HR', 'MANAGER', 'AUDITOR'] },
  { href: '/reports', label: 'Reports', roles: [...AUDIT, 'FINANCE'] },
];

export function navForRole(role: string | undefined | null) {
  const normalized = normalizeRole(role);
  if (!normalized) return NAV_ITEMS.filter((item) => item.href === '/workspace' || item.href === '/profile');
  return NAV_ITEMS.filter((item) => item.roles.includes(normalized));
}

export function canAccessPath(role: string | undefined | null, pathname: string) {
  if (normalizeRole(role) === 'ADMIN') return true;
  return navForRole(role).some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}

export function canManageUsers(role: string | undefined | null) {
  return normalizeRole(role) === 'ADMIN';
}

export function canEditEmployeeProfiles(role: string | undefined | null) {
  const normalized = normalizeRole(role);
  return normalized === 'ADMIN' || normalized === 'HR';
}
