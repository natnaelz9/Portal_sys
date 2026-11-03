'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, getUser } from '@/lib/api';
import { DEMO_ACCOUNTS, ROLE_LABELS, canManageUsers, type AppRole } from '@/lib/roles';
import { Badge, Field, Modal, PageHeader, Table, useModal } from '@/components/ui';

type PortalUser = {
  id: string;
  email: string;
  fullName: string;
  role: AppRole;
  isActive: boolean;
  employee?: { id: string; employeeNo: string; position: string } | null;
};

const ROLES = DEMO_ACCOUNTS.map((a) => a.role);

export default function UsersPage() {
  const [users, setUsers] = useState<PortalUser[]>([]);
  const [depts, setDepts] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [passwordUser, setPasswordUser] = useState<PortalUser | null>(null);
  const [withEmployee, setWithEmployee] = useState(true);
  const createModal = useModal();

  async function load() {
    const [list, departments] = await Promise.all([api<PortalUser[]>('/users'), api<any[]>('/departments')]);
    setUsers(list);
    setDepts(departments);
  }

  useEffect(() => {
    if (!canManageUsers(getUser()?.role)) {
      setError('Only the system administrator can manage login accounts.');
      return;
    }
    load().catch((err) => setError(err instanceof Error ? err.message : 'Could not load users'));
  }, []);

  async function createUser(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const form = e.currentTarget;
    const d = Object.fromEntries(new FormData(form).entries());
    await api('/users', {
      method: 'POST',
      body: JSON.stringify({
        fullName: d.fullName,
        email: d.email,
        role: d.role,
        password: d.password,
        createEmployee: withEmployee,
        employeeNo: d.employeeNo,
        position: d.position,
        phone: d.phone,
        departmentId: d.departmentId,
        salary: d.salary ? Number(d.salary) : 0,
        hireDate: d.hireDate,
      }),
    });
    form.reset();
    createModal.close();
    await load();
  }

  async function changePassword(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!passwordUser) return;
    const d = Object.fromEntries(new FormData(e.currentTarget).entries());
    await api(`/users/${passwordUser.id}/password`, {
      method: 'PATCH',
      body: JSON.stringify({ password: d.password }),
    });
    setPasswordUser(null);
  }

  async function toggleActive(user: PortalUser) {
    await api(`/users/${user.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !user.isActive }),
    });
    await load();
  }

  return (
    <div>
      <PageHeader
        title="User accounts"
        subtitle="Create portal logins from the company role list and set or change passwords"
        action={<button className="btn-primary" onClick={createModal.openModal}>Create account</button>}
      />
      {error ? <p className="mb-4 text-sm text-rose-700">{error}</p> : null}
      <Table
        headers={['Name', 'Email', 'Role', 'Employee', 'Status', '']}
        rows={users.map((u) => [
          u.fullName,
          u.email,
          ROLE_LABELS[u.role] || u.role,
          u.employee ? (
            <Link key={u.id} href={`/employees/${u.employee.id}`} className="text-leaf">
              {u.employee.employeeNo} · {u.employee.position}
            </Link>
          ) : 'No profile',
          <Badge key={`${u.id}-s`} status={u.isActive ? 'APPROVED' : 'REJECTED'} />,
          <div key={`${u.id}-a`} className="flex flex-wrap gap-2">
            <button className="text-leaf" onClick={() => setPasswordUser(u)}>Password</button>
            <button className="text-roast-700" onClick={() => toggleActive(u)}>{u.isActive ? 'Disable' : 'Enable'}</button>
          </div>,
        ])}
      />
      <Modal title="Create user account" open={createModal.open} onClose={createModal.close}>
        <form className="grid gap-3 md:grid-cols-2" onSubmit={createUser}>
          <Field label="Full name"><input name="fullName" className="input" required /></Field>
          <Field label="Email"><input name="email" type="email" className="input" required /></Field>
          <Field label="Role">
            <select name="role" className="input">
              {ROLES.map((role) => (
                <option key={role} value={role}>{ROLE_LABELS[role]}</option>
              ))}
            </select>
          </Field>
          <Field label="Password"><input name="password" type="text" className="input" minLength={8} required /></Field>
          <label className="md:col-span-2 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={withEmployee} onChange={(e) => setWithEmployee(e.target.checked)} />
            Also create an employee profile
          </label>
          {withEmployee ? (
            <>
              <Field label="Employee no"><input name="employeeNo" className="input" required={withEmployee} /></Field>
              <Field label="Position"><input name="position" className="input" required={withEmployee} /></Field>
              <Field label="Phone"><input name="phone" className="input" /></Field>
              <Field label="Salary"><input name="salary" type="number" className="input" /></Field>
              <Field label="Hire date"><input name="hireDate" type="date" className="input" required={withEmployee} /></Field>
              <Field label="Department">
                <select name="departmentId" className="input">
                  {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </Field>
            </>
          ) : null}
          <div className="md:col-span-2">
            <button className="btn-primary">Create login</button>
          </div>
        </form>
      </Modal>
      <Modal title={passwordUser ? `Set password for ${passwordUser.fullName}` : 'Password'} open={Boolean(passwordUser)} onClose={() => setPasswordUser(null)}>
        <form className="space-y-3" onSubmit={changePassword}>
          <p className="text-sm text-roast-600">Give this person a new password. They can sign in with it immediately.</p>
          <Field label="New password"><input name="password" type="text" className="input" minLength={8} required /></Field>
          <button className="btn-primary">Save password</button>
        </form>
      </Modal>
    </div>
  );
}
