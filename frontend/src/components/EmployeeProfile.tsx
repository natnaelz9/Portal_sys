'use client';

import { FormEvent, useEffect, useState } from 'react';
import { api, apiBlob, apiForm, money } from '@/lib/api';
import { canEditEmployeeProfiles, ROLE_LABELS, type AppRole } from '@/lib/roles';
import { Badge, Field, Table } from '@/components/ui';

type Employee = {
  id: string;
  employeeNo: string;
  fullName: string;
  email: string;
  phone?: string;
  position: string;
  hireDate: string;
  salary: string | number;
  address?: string;
  dateOfBirth?: string;
  nationalId?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
  notes?: string;
  photoStoredName?: string | null;
  department?: { name: string };
  user?: { email: string; role: AppRole; isActive: boolean };
  documents?: {
    id: string;
    title: string;
    category: string;
    fileName: string;
    createdAt: string;
    uploadedBy?: { fullName: string };
  }[];
  evaluations?: { id: string; period: string; score: string | number; comments?: string }[];
  leaveBalance?: { year: number; entitlement: number; used: number; pending: number; remaining: number };
  leaves?: {
    id: string;
    type: string;
    startDate: string;
    endDate: string;
    days?: string | number;
    status: string;
    reportFileName?: string | null;
    reportStoredName?: string | null;
  }[];
  assignments?: { id: string; title: string; dueDate?: string; status: string }[];
};

const CATEGORIES = ['ID_CARD', 'CONTRACT', 'CERTIFICATE', 'MEDICAL', 'PAYSLIP', 'OTHER'];

export function EmployeeProfile({
  employeeId,
  role,
  onUpdated,
}: {
  employeeId: string;
  role?: string | null;
  onUpdated?: () => void;
}) {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const canEdit = canEditEmployeeProfiles(role);

  async function load() {
    const data = await api<Employee>(`/employees/${employeeId}`);
    setEmployee(data);
    if (data.photoStoredName) {
      try {
        const blob = await apiBlob(`/employees/${employeeId}/photo`);
        setPhotoUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
      } catch {
        setPhotoUrl(null);
      }
    } else {
      setPhotoUrl(null);
    }
  }

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : 'Could not load profile'));
    return () => {
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId]);

  async function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    const d = Object.fromEntries(new FormData(e.currentTarget).entries());
    await api(`/employees/${employeeId}/profile`, { method: 'PATCH', body: JSON.stringify(d) });
    setMessage('Profile saved');
    await load();
    onUpdated?.();
  }

  async function uploadPhoto(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (!(data.get('file') as File)?.name) return;
    await apiForm(`/employees/${employeeId}/photo`, data);
    form.reset();
    setMessage('Photo uploaded');
    await load();
  }

  async function uploadDocument(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (!(data.get('file') as File)?.name) return;
    await apiForm(`/employees/${employeeId}/documents`, data);
    form.reset();
    setMessage('Document uploaded');
    await load();
  }

  async function openLeaveReport(leaveId: string) {
    const blob = await apiBlob(`/leaves/${leaveId}/report`);
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function openDocument(docId: string) {
    const blob = await apiBlob(`/employees/${employeeId}/documents/${docId}/file`);
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  if (error) return <p className="text-sm text-rose-700">{error}</p>;
  if (!employee) return <p>Loading profile…</p>;

  return (
    <div className="space-y-6">
      {message ? <p className="text-sm text-leaf">{message}</p> : null}
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <div className="card p-4 text-center">
          <div className="mx-auto h-40 w-40 overflow-hidden rounded-2xl bg-cream">
            {photoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl} alt={employee.fullName} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-roast-600">No photo</div>
            )}
          </div>
          <p className="mt-3 font-display text-xl">{employee.fullName}</p>
          <p className="text-sm text-roast-600">{employee.position}</p>
          <p className="mt-1 text-xs uppercase tracking-wide text-roast-600">{employee.employeeNo}</p>
        </div>
        <div className="card p-5">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div><dt className="text-xs uppercase text-roast-600">Department</dt><dd>{employee.department?.name || '—'}</dd></div>
            <div><dt className="text-xs uppercase text-roast-600">Email</dt><dd>{employee.email}</dd></div>
            <div><dt className="text-xs uppercase text-roast-600">Phone</dt><dd>{employee.phone || '—'}</dd></div>
            <div><dt className="text-xs uppercase text-roast-600">Hire date</dt><dd>{new Date(employee.hireDate).toLocaleDateString()}</dd></div>
            <div><dt className="text-xs uppercase text-roast-600">Salary</dt><dd>{money(employee.salary, 'ETB')}</dd></div>
            <div>
              <dt className="text-xs uppercase text-roast-600">Portal role</dt>
              <dd>{employee.user ? ROLE_LABELS[employee.user.role] || employee.user.role : 'No login'}</dd>
            </div>
            <div><dt className="text-xs uppercase text-roast-600">National ID</dt><dd>{employee.nationalId || '—'}</dd></div>
            <div><dt className="text-xs uppercase text-roast-600">Date of birth</dt><dd>{employee.dateOfBirth ? new Date(employee.dateOfBirth).toLocaleDateString() : '—'}</dd></div>
            <div className="sm:col-span-2"><dt className="text-xs uppercase text-roast-600">Address</dt><dd>{employee.address || '—'}</dd></div>
            <div><dt className="text-xs uppercase text-roast-600">Emergency contact</dt><dd>{employee.emergencyContact || '—'}</dd></div>
            <div><dt className="text-xs uppercase text-roast-600">Emergency phone</dt><dd>{employee.emergencyPhone || '—'}</dd></div>
          </dl>
          {employee.notes ? <p className="mt-4 text-sm text-roast-700">{employee.notes}</p> : null}
        </div>
      </div>

      <div>
        <h2 className="mb-3 font-display text-xl">HR documents</h2>
        <Table
          headers={['Title', 'Category', 'File', 'Uploaded by', '']}
          rows={(employee.documents || []).map((doc) => [
            doc.title,
            doc.category.replace('_', ' '),
            doc.fileName,
            doc.uploadedBy?.fullName || '—',
            <button key={doc.id} className="text-leaf" onClick={() => openDocument(doc.id)}>
              Open
            </button>,
          ])}
        />
      </div>

      {canEdit ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <form className="card space-y-3 p-5" onSubmit={saveProfile}>
            <h3 className="font-semibold">Update profile</h3>
            <Field label="Phone"><input name="phone" className="input" defaultValue={employee.phone || ''} /></Field>
            <Field label="Position"><input name="position" className="input" defaultValue={employee.position} /></Field>
            <Field label="Address"><input name="address" className="input" defaultValue={employee.address || ''} /></Field>
            <Field label="Date of birth"><input name="dateOfBirth" type="date" className="input" defaultValue={employee.dateOfBirth?.slice(0, 10) || ''} /></Field>
            <Field label="National ID"><input name="nationalId" className="input" defaultValue={employee.nationalId || ''} /></Field>
            <Field label="Emergency contact"><input name="emergencyContact" className="input" defaultValue={employee.emergencyContact || ''} /></Field>
            <Field label="Emergency phone"><input name="emergencyPhone" className="input" defaultValue={employee.emergencyPhone || ''} /></Field>
            <Field label="Notes"><textarea name="notes" className="input" defaultValue={employee.notes || ''} /></Field>
            <button className="btn-primary">Save profile</button>
          </form>
          <div className="space-y-6">
            <form className="card space-y-3 p-5" onSubmit={uploadPhoto}>
              <h3 className="font-semibold">Upload photo</h3>
              <Field label="Photo"><input name="file" type="file" accept="image/*" className="input" required /></Field>
              <button className="btn-primary">Save photo</button>
            </form>
            <form className="card space-y-3 p-5" onSubmit={uploadDocument}>
              <h3 className="font-semibold">Upload HR document</h3>
              <Field label="Title"><input name="title" className="input" placeholder="Employment contract" required /></Field>
              <Field label="Category">
                <select name="category" className="input">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
                </select>
              </Field>
              <Field label="File"><input name="file" type="file" className="input" required /></Field>
              <button className="btn-primary">Upload document</button>
            </form>
          </div>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 font-display text-xl">Leave</h2>
          {employee.leaveBalance ? (
            <p className="mb-3 text-sm text-roast-700">
              {Number(employee.leaveBalance.remaining).toLocaleString(undefined, { maximumFractionDigits: 1 })} of{' '}
              {Number(employee.leaveBalance.entitlement).toLocaleString(undefined, { maximumFractionDigits: 1 })} days left in{' '}
              {employee.leaveBalance.year}. Used {Number(employee.leaveBalance.used).toLocaleString(undefined, { maximumFractionDigits: 1 })}, pending{' '}
              {Number(employee.leaveBalance.pending).toLocaleString(undefined, { maximumFractionDigits: 1 })}.
            </p>
          ) : null}
          <Table
            headers={['Type', 'From', 'To', 'Days', 'Status', 'Report']}
            rows={(employee.leaves || []).map((l) => [
              l.type,
              new Date(l.startDate).toLocaleDateString(),
              new Date(l.endDate).toLocaleDateString(),
              Number(l.days || 0).toLocaleString(undefined, { maximumFractionDigits: 1 }),
              <Badge key={l.id} status={l.status} />,
              l.reportStoredName ? (
                <button key={`${l.id}-report`} className="text-leaf" onClick={() => openLeaveReport(l.id)}>
                  {l.reportFileName || 'Open'}
                </button>
              ) : '—',
            ])}
          />
        </div>
        <div>
          <h2 className="mb-3 font-display text-xl">Performance</h2>
          <Table
            headers={['Period', 'Score', 'Comments']}
            rows={(employee.evaluations || []).map((ev) => [ev.period, String(ev.score), ev.comments || '—'])}
          />
        </div>
      </div>
    </div>
  );
}
