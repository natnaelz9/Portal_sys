export type AppRole =
  | 'ADMIN'
  | 'MANAGER'
  | 'PROCUREMENT'
  | 'WAREHOUSE'
  | 'QUALITY'
  | 'EXPORT'
  | 'DOCUMENTATION'
  | 'FINANCE'
  | 'HR';

export const ROLE_LABELS: Record<AppRole, string> = {
  ADMIN: 'System administrator',
  MANAGER: 'General manager',
  PROCUREMENT: 'Purchasing officer',
  WAREHOUSE: 'Warehouse keeper',
  QUALITY: 'Quality controller',
  EXPORT: 'Export / sales officer',
  DOCUMENTATION: 'Export documentation officer',
  FINANCE: 'Accountant / finance officer',
  HR: 'HR officer',
};

export const DEMO_ACCOUNTS: {
  role: AppRole;
  email: string;
  password: string;
  fullName: string;
  title: string;
}[] = [
  { role: 'ADMIN', email: 'admin@temerachi.com', password: 'Admin123!', fullName: 'System Administrator', title: 'User accounts, all modules, and activity logs' },
  { role: 'MANAGER', email: 'manager@temerachi.com', password: 'Manager123!', fullName: 'Tigist Bekele', title: 'Dashboard, reports, purchase and document approval' },
  { role: 'PROCUREMENT', email: 'procurement@temerachi.com', password: 'Procure123!', fullName: 'Selam Tesfaye', title: 'Suppliers, farmers, and coffee purchasing' },
  { role: 'WAREHOUSE', email: 'warehouse@temerachi.com', password: 'Warehouse123!', fullName: 'Dawit Haile', title: 'Lots, bags, transfers, and stock alerts' },
  { role: 'QUALITY', email: 'quality@temerachi.com', password: 'Quality123!', fullName: 'Hiwot Alemu', title: 'Cupping, certificates, and rejected lots' },
  { role: 'EXPORT', email: 'export@temerachi.com', password: 'Export123!', fullName: 'Yonas Mekonnen', title: 'Buyers, contracts, orders, and shipments' },
  { role: 'DOCUMENTATION', email: 'docs@temerachi.com', password: 'Docs123!', fullName: 'Abel Kebede', title: 'Invoices, permits, COO, and shipping documents' },
  { role: 'FINANCE', email: 'finance@temerachi.com', password: 'Finance123!', fullName: 'Meron Girma', title: 'Invoices, cash, FX, and P&L' },
  { role: 'HR', email: 'hr@temerachi.com', password: 'Hr123!', fullName: 'Bethlehem Tadesse', title: 'Staff profiles, attendance, leave, and payroll' },
];

export const ROLE_HOME = '/workspace';

export function normalizeRole(value: string | undefined | null): AppRole | null {
  if (value === 'STAFF' || value === 'AUDITOR') return 'DOCUMENTATION';
  if (value && DEMO_ACCOUNTS.some((a) => a.role === value)) return value as AppRole;
  return null;
}

export function isAppRole(value: string | undefined | null): value is AppRole {
  return Boolean(normalizeRole(value));
}

const ALL: AppRole[] = DEMO_ACCOUNTS.map((a) => a.role);
const LEADERSHIP: AppRole[] = ['ADMIN', 'MANAGER'];

export type NavItem = {
  href: string;
  label: string;
  roles: AppRole[];
};

export const NAV_ITEMS: NavItem[] = [
  { href: '/workspace', label: 'My workspace', roles: ALL },
  { href: '/profile', label: 'My profile', roles: ALL },
  { href: '/users', label: 'User accounts', roles: ['ADMIN'] },
  { href: '/dashboard', label: 'Executive dashboard', roles: LEADERSHIP },
  { href: '/suppliers', label: 'Suppliers & Farmers', roles: [...LEADERSHIP, 'PROCUREMENT'] },
  { href: '/purchases', label: 'Purchasing', roles: [...LEADERSHIP, 'PROCUREMENT'] },
  { href: '/inventory', label: 'Warehouse', roles: [...LEADERSHIP, 'WAREHOUSE', 'QUALITY'] },
  { href: '/quality', label: 'Quality Control', roles: [...LEADERSHIP, 'QUALITY'] },
  { href: '/buyers', label: 'International Buyers', roles: [...LEADERSHIP, 'EXPORT'] },
  { href: '/export-orders', label: 'Export Orders', roles: [...LEADERSHIP, 'EXPORT', 'DOCUMENTATION'] },
  { href: '/documents', label: 'Export Documents', roles: [...LEADERSHIP, 'DOCUMENTATION', 'EXPORT'] },
  { href: '/finance', label: 'Finance', roles: [...LEADERSHIP, 'FINANCE'] },
  { href: '/employees', label: 'Employees', roles: [...LEADERSHIP, 'HR'] },
  { href: '/reports', label: 'Reports', roles: [...LEADERSHIP, 'FINANCE'] },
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

export function canWritePurchases(role: string | undefined | null) {
  const normalized = normalizeRole(role);
  return normalized === 'ADMIN' || normalized === 'PROCUREMENT';
}

export function canApprovePurchases(role: string | undefined | null) {
  const normalized = normalizeRole(role);
  return normalized === 'ADMIN' || normalized === 'MANAGER';
}

export function canWriteDocuments(role: string | undefined | null) {
  const normalized = normalizeRole(role);
  return normalized === 'ADMIN' || normalized === 'DOCUMENTATION';
}

export function canApproveDocuments(role: string | undefined | null) {
  const normalized = normalizeRole(role);
  return normalized === 'ADMIN' || normalized === 'MANAGER';
}

export function canWriteHr(role: string | undefined | null) {
  return canEditEmployeeProfiles(role);
}

export function canViewActivityLogs(role: string | undefined | null) {
  return normalizeRole(role) === 'ADMIN';
}
