'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, getUser, kg, money } from '@/lib/api';
import { normalizeRole, type AppRole } from '@/lib/roles';
import { Badge, PageHeader, Table } from '@/components/ui';

type WorkspaceData = {
  kpis?: any;
  purchases?: any[];
  suppliers?: any[];
  inventory?: any[];
  alerts?: any;
  tests?: any[];
  certs?: any[];
  rejects?: any[];
  buyers?: any[];
  orders?: any[];
  shipments?: any[];
  documents?: any[];
  summary?: any;
  invoices?: any[];
  expenses?: any[];
  employees?: any[];
  attendance?: any[];
  leaves?: any[];
  payroll?: any[];
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs uppercase tracking-wide text-roast-600">{label}</p>
      <p className="mt-2 font-display text-2xl">{value}</p>
    </div>
  );
}

function Actions({ items }: { items: { href: string; label: string }[] }) {
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {items.map((item) => (
        <Link key={item.href} href={item.href} className="btn-primary">
          {item.label}
        </Link>
      ))}
    </div>
  );
}

export default function WorkspacePage() {
  const [user, setUser] = useState<{ fullName: string; role: string; email: string } | null>(null);
  const [data, setData] = useState<WorkspaceData | null>(null);
  const role: AppRole = normalizeRole(user?.role) || 'AUDITOR';

  useEffect(() => {
    setUser(getUser());
  }, []);

  useEffect(() => {
    if (!user) return;
    async function load() {
      const kpis = await api('/dashboard/kpis').catch(() => null);
      if (role === 'ADMIN' || role === 'MANAGER' || role === 'AUDITOR') {
        setData({ kpis });
        return;
      }
      if (role === 'PROCUREMENT') {
        const [purchases, suppliers] = await Promise.all([
          api<{ items: any[] }>('/purchases?limit=8'),
          api<{ items: any[] }>('/suppliers?limit=8'),
        ]);
        setData({ kpis, purchases: purchases.items, suppliers: suppliers.items });
        return;
      }
      if (role === 'WAREHOUSE') {
        const [inventory, alerts] = await Promise.all([
          api<{ items: any[] }>('/inventory?limit=8'),
          api('/inventory/alerts').catch(() => null),
        ]);
        setData({ kpis, inventory: inventory.items, alerts });
        return;
      }
      if (role === 'QUALITY') {
        const [tests, certs, rejects] = await Promise.all([
          api<any[]>('/quality/tests'),
          api<any[]>('/quality/certificates'),
          api<any[]>('/quality/rejections'),
        ]);
        setData({ kpis, tests, certs, rejects });
        return;
      }
      if (role === 'EXPORT') {
        const [buyers, orders, shipments, documents] = await Promise.all([
          api<{ items: any[] }>('/buyers?limit=8'),
          api<any[]>('/sales-orders'),
          api<any[]>('/shipments'),
          api<any[]>('/documents'),
        ]);
        setData({ kpis, buyers: buyers.items, orders, shipments, documents });
        return;
      }
      if (role === 'FINANCE') {
        const [summary, invoices, expenses] = await Promise.all([
          api('/finance/summary'),
          api<any[]>('/invoices'),
          api<any[]>('/expenses'),
        ]);
        setData({ kpis, summary, invoices, expenses });
        return;
      }
      if (role === 'HR') {
        const [employees, attendance, leaves, payroll] = await Promise.all([
          api<any[]>('/employees'),
          api<any[]>('/attendance'),
          api<any[]>('/leaves'),
          api<any[]>('/payroll'),
        ]);
        setData({ kpis, employees, attendance, leaves, payroll });
        return;
      }
      setData({ kpis });
    }
    load().catch(() => setData({}));
  }, [role, user]);

  if (!user || !data) return <p>Loading workspace…</p>;

  return <RoleWorkspace role={role} name={user?.fullName || 'Team member'} email={user?.email || ''} data={data} />;
}

function RoleWorkspace({
  role,
  name,
  email,
  data,
}: {
  role: AppRole;
  name: string;
  email: string;
  data: WorkspaceData;
}) {
  const k = data.kpis;

  if (role === 'ADMIN') {
    return (
      <div>
        <PageHeader title="Admin workspace" subtitle={`Welcome back, ${name}. You have full control of the Temerachi portal.`} />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="On-hand stock" value={kg(k?.stockKg)} />
          <Stat label="Open orders" value={String(k?.openOrders ?? 0)} />
          <Stat label="Employees" value={String(k?.employees ?? 0)} />
          <Stat label="Export revenue" value={money(k?.revenue, 'USD')} />
        </div>
        <Actions
          items={[
            { href: '/dashboard', label: 'Executive dashboard' },
            { href: '/users', label: 'Create user accounts' },
            { href: '/employees', label: 'Staff profiles' },
            { href: '/reports', label: 'Company reports' },
          ]}
        />
      </div>
    );
  }

  if (role === 'MANAGER') {
    return (
      <div>
        <PageHeader title="Operations manager" subtitle="Watch procurement, warehouse, quality, export, and finance in one view." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Purchased volume" value={kg(k?.purchaseVolumeKg)} />
          <Stat label="Stock" value={kg(k?.stockKg)} />
          <Stat label="Shipments" value={String(k?.shipments ?? 0)} />
          <Stat label="Estimated profit" value={money(k?.profit, 'USD')} />
        </div>
        <Actions
          items={[
            { href: '/dashboard', label: 'KPI dashboard' },
            { href: '/reports', label: 'Analytics' },
            { href: '/export-orders', label: 'Export pipeline' },
          ]}
        />
      </div>
    );
  }

  if (role === 'PROCUREMENT') {
    return (
      <div>
        <PageHeader title="Procurement workspace" subtitle="Source Ethiopian lots from farmers, cooperatives, and washing stations." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Stat label="Suppliers" value={String(k?.suppliers ?? data.suppliers?.length ?? 0)} />
          <Stat label="Farmers" value={String(k?.farmers ?? 0)} />
          <Stat label="Purchases" value={String(k?.purchases ?? data.purchases?.length ?? 0)} />
        </div>
        <h2 className="mb-3 mt-8 font-display text-xl">Recent purchases</h2>
        <Table
          headers={['Number', 'Supplier', 'Origin', 'Qty', 'Status']}
          rows={(data.purchases || []).map((p) => [p.number, p.supplier?.name, p.origin, kg(p.quantityKg), <Badge key={p.id} status={p.status} />])}
        />
        <Actions items={[{ href: '/purchases', label: 'Open purchasing' }, { href: '/suppliers', label: 'Suppliers & farmers' }]} />
      </div>
    );
  }

  if (role === 'WAREHOUSE') {
    return (
      <div>
        <PageHeader title="Warehouse workspace" subtitle="Track lots, transfers, and low-stock alerts across stores." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Stat label="On-hand stock" value={kg(k?.stockKg)} />
          <Stat label="Lots" value={String(data.inventory?.length ?? 0)} />
          <Stat label="Low-stock alerts" value={String(data.alerts?.lowStock?.length ?? k?.lowStock?.length ?? 0)} />
        </div>
        <h2 className="mb-3 mt-8 font-display text-xl">Current lots</h2>
        <Table
          headers={['Lot', 'Warehouse', 'Origin', 'Grade', 'Qty']}
          rows={(data.inventory || []).map((l) => [l.lotNumber, l.warehouse?.name, l.origin, l.grade, kg(l.quantityKg)])}
        />
        <Actions items={[{ href: '/inventory', label: 'Open warehouse' }]} />
      </div>
    );
  }

  if (role === 'QUALITY') {
    return (
      <div>
        <PageHeader title="Quality control workspace" subtitle="Cupping, moisture, certificates, and rejected lots." />
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat label="Lab tests" value={String(data.tests?.length ?? 0)} />
          <Stat label="Certificates" value={String(data.certs?.length ?? 0)} />
          <Stat label="Rejections" value={String(data.rejects?.length ?? 0)} />
        </div>
        <h2 className="mb-3 mt-8 font-display text-xl">Latest tests</h2>
        <Table
          headers={['Sample', 'Grade', 'Cup score', 'Result']}
          rows={(data.tests || []).slice(0, 8).map((t) => [
            t.sample?.code || '—',
            t.gradeResult || '—',
            String(t.cupScore ?? '—'),
            <Badge key={t.id} status={t.passed ? 'APPROVED' : 'REJECTED'} />,
          ])}
        />
        <Actions items={[{ href: '/quality', label: 'Open quality control' }, { href: '/inventory', label: 'Inspect lots' }]} />
      </div>
    );
  }

  if (role === 'EXPORT') {
    return (
      <div>
        <PageHeader title="Export workspace" subtitle="Buyers, contracts, shipments, and shipping documents." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Buyers" value={String(k?.buyers ?? data.buyers?.length ?? 0)} />
          <Stat label="Open orders" value={String(k?.openOrders ?? 0)} />
          <Stat label="Shipments" value={String(k?.shipments ?? data.shipments?.length ?? 0)} />
          <Stat label="Documents" value={String(data.documents?.length ?? 0)} />
        </div>
        <h2 className="mb-3 mt-8 font-display text-xl">Shipments</h2>
        <Table
          headers={['Number', 'Port', 'Qty', 'Status']}
          rows={(data.shipments || []).slice(0, 8).map((s) => [s.number, s.destPort, kg(s.quantityKg), <Badge key={s.id} status={s.status} />])}
        />
        <Actions
          items={[
            { href: '/buyers', label: 'Buyers' },
            { href: '/export-orders', label: 'Orders & shipments' },
            { href: '/documents', label: 'Export documents' },
          ]}
        />
      </div>
    );
  }

  if (role === 'FINANCE') {
    return (
      <div>
        <PageHeader title="Finance workspace" subtitle="Cash, invoices, expenses, and export revenue." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Revenue" value={money(k?.revenue ?? data.summary?.revenue, 'USD')} />
          <Stat label="Profit" value={money(k?.profit ?? data.summary?.profit, 'USD')} />
          <Stat label="Invoices" value={String(data.invoices?.length ?? 0)} />
          <Stat label="Expenses" value={String(data.expenses?.length ?? 0)} />
        </div>
        <h2 className="mb-3 mt-8 font-display text-xl">Recent invoices</h2>
        <Table
          headers={['Number', 'Kind', 'Amount', 'Status']}
          rows={(data.invoices || []).slice(0, 8).map((i) => [i.number, i.kind, money(i.amount, i.currency || 'USD'), <Badge key={i.id} status={i.status} />])}
        />
        <Actions items={[{ href: '/finance', label: 'Open finance' }, { href: '/reports', label: 'Financial reports' }]} />
      </div>
    );
  }

  if (role === 'HR') {
    return (
      <div>
        <PageHeader title="HR workspace" subtitle="People, attendance, leave, and payroll for Temerachi staff." />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Stat label="Employees" value={String(k?.employees ?? data.employees?.length ?? 0)} />
          <Stat label="Attendance logs" value={String(data.attendance?.length ?? 0)} />
          <Stat label="Leave requests" value={String(data.leaves?.length ?? 0)} />
          <Stat label="Payroll runs" value={String(data.payroll?.length ?? 0)} />
        </div>
        <h2 className="mb-3 mt-8 font-display text-xl">Team</h2>
        <Table
          headers={['Name', 'Position', 'Department', 'Email']}
          rows={(data.employees || []).map((e) => [e.fullName, e.position, e.department?.name, e.email])}
        />
        <Actions items={[{ href: '/employees', label: 'Open HR records' }, { href: '/profile', label: 'My profile' }]} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Auditor workspace" subtitle={`Hello ${name}. This login is read-only across Temerachi modules.`} />
      <div className="card p-5">
        <p className="text-sm text-roast-600">Signed in as</p>
        <p className="mt-1 font-display text-2xl">{name}</p>
        <p className="text-sm text-roast-600">{email}</p>
        <p className="mt-4 text-sm">
          Review purchasing, warehouse, quality, export, finance, and HR records. You cannot create or change data from this account.
        </p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <Stat label="On-hand stock" value={kg(k?.stockKg)} />
        <Stat label="Open orders" value={String(k?.openOrders ?? 0)} />
        <Stat label="Shipments" value={String(k?.shipments ?? 0)} />
      </div>
      <Actions items={[{ href: '/dashboard', label: 'Executive dashboard' }, { href: '/reports', label: 'Reports' }, { href: '/profile', label: 'My profile' }]} />
    </div>
  );
}
