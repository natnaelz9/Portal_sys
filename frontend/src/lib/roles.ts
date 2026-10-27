export type AppRole =
  | 'ADMIN'
  | 'MANAGER'
  | 'PROCUREMENT'
  | 'WAREHOUSE'
  | 'QUALITY'
  | 'EXPORT'
  | 'FINANCE'
  | 'HR'
  | 'STAFF';

export const DEMO_ACCOUNTS: {
  role: AppRole;
  email: string;
  password: string;
  fullName: string;
  title: string;
}[] = [
  { role: 'ADMIN', email: 'admin@temerachi.com', password: 'Admin123!', fullName: 'System Administrator', title: 'Full portal access' },
  { role: 'MANAGER', email: 'manager@temerachi.com', password: 'Manager123!', fullName: 'Tigist Bekele', title: 'Operations overview' },
  { role: 'PROCUREMENT', email: 'procurement@temerachi.com', password: 'Procure123!', fullName: 'Selam Tesfaye', title: 'Suppliers and purchasing' },
  { role: 'WAREHOUSE', email: 'warehouse@temerachi.com', password: 'Warehouse123!', fullName: 'Dawit Haile', title: 'Lots and stock' },
  { role: 'QUALITY', email: 'quality@temerachi.com', password: 'Quality123!', fullName: 'Hiwot Alemu', title: 'Cupping and certificates' },
  { role: 'EXPORT', email: 'export@temerachi.com', password: 'Export123!', fullName: 'Yonas Mekonnen', title: 'Buyers, orders, documents' },
  { role: 'FINANCE', email: 'finance@temerachi.com', password: 'Finance123!', fullName: 'Meron Girma', title: 'Invoices and cash' },
  { role: 'HR', email: 'hr@temerachi.com', password: 'Hr123!', fullName: 'Bethlehem Tadesse', title: 'People and payroll' },
  { role: 'STAFF', email: 'staff@temerachi.com', password: 'Staff123!', fullName: 'Abel Kebede', title: 'Limited staff view' },
];

export const ROLE_HOME = '/workspace';

export function isAppRole(value: string | undefined | null): value is AppRole {
  return Boolean(value && DEMO_ACCOUNTS.some((a) => a.role === value));
}

const ALL: AppRole[] = DEMO_ACCOUNTS.map((a) => a.role);

export type NavItem = {
  href: string;
  label: string;
  roles: AppRole[];
};

export const NAV_ITEMS: NavItem[] = [
  { href: '/workspace', label: 'My workspace', roles: ALL },
  { href: '/dashboard', label: 'Executive dashboard', roles: ['ADMIN', 'MANAGER'] },
  { href: '/suppliers', label: 'Suppliers & Farmers', roles: ['ADMIN', 'MANAGER', 'PROCUREMENT'] },
  { href: '/purchases', label: 'Purchasing', roles: ['ADMIN', 'MANAGER', 'PROCUREMENT'] },
  { href: '/inventory', label: 'Warehouse', roles: ['ADMIN', 'MANAGER', 'WAREHOUSE', 'QUALITY'] },
  { href: '/quality', label: 'Quality Control', roles: ['ADMIN', 'MANAGER', 'QUALITY'] },
  { href: '/buyers', label: 'International Buyers', roles: ['ADMIN', 'MANAGER', 'EXPORT'] },
  { href: '/export-orders', label: 'Export Orders', roles: ['ADMIN', 'MANAGER', 'EXPORT'] },
  { href: '/documents', label: 'Export Documents', roles: ['ADMIN', 'MANAGER', 'EXPORT'] },
  { href: '/finance', label: 'Finance', roles: ['ADMIN', 'MANAGER', 'FINANCE'] },
  { href: '/employees', label: 'Employees', roles: ['ADMIN', 'HR'] },
  { href: '/reports', label: 'Reports', roles: ['ADMIN', 'MANAGER', 'FINANCE'] },
];

export function navForRole(role: string | undefined | null) {
  if (!isAppRole(role)) return NAV_ITEMS.filter((item) => item.href === '/workspace');
  return NAV_ITEMS.filter((item) => item.roles.includes(role));
}

export function canAccessPath(role: string | undefined | null, pathname: string) {
  if (role === 'ADMIN') return true;
  return navForRole(role).some((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}
