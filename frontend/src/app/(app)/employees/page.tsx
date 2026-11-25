'use client';

import Link from 'next/link';
import { FormEvent, useEffect, useState } from 'react';
import { api, apiBlob, apiForm, money } from '@/lib/api';
import { ROLE_LABELS } from '@/lib/roles';
import { Badge, Field, Modal, PageHeader, Table, useModal } from '@/components/ui';

export default function EmployeesPage() {
  const [tab, setTab] = useState<'staff' | 'attendance' | 'leave' | 'work' | 'payroll'>('staff');
  const [employees, setEmployees] = useState<any[]>([]);
  const [depts, setDepts] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [leaveBalances, setLeaveBalances] = useState<{ year: number; entitlement: number; balances: any[] } | null>(null);
  const [leaveEmployeeId, setLeaveEmployeeId] = useState('');
  const [formError, setFormError] = useState('');
  const [shifts, setShifts] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [evals, setEvals] = useState<any[]>([]);
  const [payroll, setPayroll] = useState<any[]>([]);
  const modal = useModal();

  async function load() {
    const [e, d, l, a, lv, sh, asg, ev, pay, balances] = await Promise.all([
      api<any[]>('/employees'),
      api<any[]>('/departments'),
      api<any[]>('/activity-logs'),
      api<any[]>('/attendance'),
      api<any[]>('/leaves'),
      api<any[]>('/shifts'),
      api<any[]>('/assignments'),
      api<any[]>('/evaluations'),
      api<any[]>('/payroll'),
      api<{ year: number; entitlement: number; balances: any[] }>('/leave-balances'),
    ]);
    setEmployees(e);
    setLeaveBalances(balances);
    setLeaveEmployeeId((current) => current || e[0]?.id || '');
    setDepts(d);
    setLogs(l);
    setAttendance(a);
    setLeaves(lv);
    setShifts(sh);
    setAssignments(asg);
    setEvals(ev);
    setPayroll(pay);
  }

  useEffect(() => {
    load().catch(console.error);
  }, []);

  async function post(path: string, body: unknown) {
    await api(path, { method: 'POST', body: JSON.stringify(body) });
    modal.close();
    await load();
  }

  function daysLabel(value: number | string | null | undefined) {
    return Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 1 });
  }

  async function openLeaveReport(id: string) {
    const blob = await apiBlob(`/leaves/${id}/report`);
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  async function attachLeaveReport(id: string, file: File) {
    const data = new FormData();
    data.append('report', file);
    await apiForm(`/leaves/${id}/report`, data);
    await load();
  }

  async function requestLeave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError('');
    const form = e.currentTarget;
    const data = new FormData(form);
    const report = data.get('report');
    if (report instanceof File && !report.name) data.delete('report');
    if (!String(data.get('days') || '').trim()) data.delete('days');
    try {
      await apiForm('/leaves', data);
      form.reset();
      setFormError('');
      modal.close();
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not request leave');
    }
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget).entries());
    await post('/employees', { ...d, salary: Number(d.salary) });
  }

  return (
    <div>
      <PageHeader
        title="Employee management"
        subtitle="Staff, departments, attendance, leave, shifts, assignments, payroll, and activity logs"
        action={<button className="btn-primary" onClick={modal.openModal}>Add HR record</button>}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {(['staff', 'attendance', 'leave', 'work', 'payroll'] as const).map((t) => (
          <button key={t} className={tab === t ? 'btn-primary' : 'btn-ghost'} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      {tab === 'staff' ? (
        <>
          <Table
            headers={['No', 'Name', 'Position', 'Department', 'Role', 'Email', 'Salary']}
            rows={employees.map((e) => [
              e.employeeNo,
              <Link key={e.id} href={`/employees/${e.id}`} className="font-semibold text-leaf">{e.fullName}</Link>,
              e.position,
              e.department?.name,
              e.user?.role ? ROLE_LABELS[e.user.role] || e.user.role : 'No login',
              e.email,
              money(e.salary, 'ETB'),
            ])}
          />
          <h2 className="mb-3 mt-8 font-display text-xl">User activity</h2>
          <Table
            headers={['When', 'User', 'Action', 'Entity']}
            rows={logs.map((l) => [
              new Date(l.createdAt).toLocaleString(),
              l.user?.fullName,
              l.action,
              `${l.entity} ${l.entityId || ''}`,
            ])}
          />
        </>
      ) : null}
      {tab === 'attendance' ? (
        <Table
          headers={['Date', 'Employee', 'Status', 'Check in']}
          rows={attendance.map((a) => [
            new Date(a.date).toLocaleDateString(),
            a.employee?.fullName,
            <Badge key={a.id} status={a.status} />,
            a.checkIn ? new Date(a.checkIn).toLocaleTimeString() : '—',
          ])}
        />
      ) : null}
      {tab === 'leave' ? (
        <div className="space-y-8">
          <div>
            <h2 className="mb-1 font-display text-xl">Leave balance {leaveBalances?.year || ''}</h2>
            <p className="mb-3 text-sm text-roast-600">
              Each person has {daysLabel(leaveBalances?.entitlement ?? 16.5)} days per year. Pending and approved leave is subtracted automatically. Rejected leave is added back.
            </p>
            <Table
              headers={['Employee', 'Allowance', 'Used', 'Pending', 'Left']}
              rows={(leaveBalances?.balances || []).map((b) => [
                b.fullName,
                daysLabel(b.entitlement),
                daysLabel(b.used),
                daysLabel(b.pending),
                daysLabel(b.remaining),
              ])}
            />
          </div>
          <div>
            <h2 className="mb-3 font-display text-xl">Requests</h2>
            <Table
              headers={['Employee', 'Type', 'From', 'To', 'Days', 'Status', 'Report', '']}
              rows={leaves.map((l) => [
                l.employee?.fullName,
                l.type,
                new Date(l.startDate).toLocaleDateString(),
                new Date(l.endDate).toLocaleDateString(),
                daysLabel(l.days || 0),
                <Badge key={l.id} status={l.status} />,
                l.reportStoredName ? (
                  <button key={`${l.id}-report`} className="text-leaf" onClick={() => openLeaveReport(l.id)}>
                    {l.reportFileName || 'Open'}
                  </button>
                ) : (
                  <label key={`${l.id}-attach`} className="cursor-pointer text-leaf">
                    Attach
                    <input
                      type="file"
                      className="hidden"
                      onChange={async (event) => {
                        const file = event.target.files?.[0];
                        if (!file) return;
                        await attachLeaveReport(l.id, file);
                      }}
                    />
                  </label>
                ),
                l.status === 'PENDING' ? (
                  <span key={`${l.id}-actions`} className="flex gap-3">
                    <button
                      className="text-leaf"
                      onClick={async () => {
                        await api(`/leaves/${l.id}/approve`, { method: 'POST' });
                        await load();
                      }}
                    >
                      Approve
                    </button>
                    <button
                      className="text-rose-700"
                      onClick={async () => {
                        await api(`/leaves/${l.id}/reject`, { method: 'POST' });
                        await load();
                      }}
                    >
                      Reject
                    </button>
                  </span>
                ) : '—',
              ])}
            />
          </div>
        </div>
      ) : null}
      {tab === 'work' ? (
        <>
          <h2 className="mb-3 font-display text-xl">Shifts</h2>
          <Table
            headers={['Date', 'Employee', 'Time', 'Location']}
            rows={shifts.map((s) => [new Date(s.date).toLocaleDateString(), s.employee?.fullName, `${s.startTime}–${s.endTime}`, s.location || '—'])}
          />
          <h2 className="mb-3 mt-8 font-display text-xl">Assignments</h2>
          <Table
            headers={['Employee', 'Title', 'Due', 'Status']}
            rows={assignments.map((a) => [a.employee?.fullName, a.title, a.dueDate ? new Date(a.dueDate).toLocaleDateString() : '—', a.status])}
          />
          <h2 className="mb-3 mt-8 font-display text-xl">Performance</h2>
          <Table
            headers={['Employee', 'Period', 'Score', 'Comments']}
            rows={evals.map((e) => [e.employee?.fullName, e.period, String(e.score), e.comments || '—'])}
          />
        </>
      ) : null}
      {tab === 'payroll' ? (
        <Table
          headers={['No', 'Name', 'Department', 'Gross', 'Tax 15%', 'Net']}
          rows={payroll.map((p) => [p.employeeNo, p.fullName, p.department, money(p.gross, 'ETB'), money(p.tax, 'ETB'), money(p.net, 'ETB')])}
        />
      ) : null}
      <Modal title="HR records" open={modal.open} onClose={modal.close}>
        <div className="grid gap-8 md:grid-cols-2">
          <form className="grid gap-3" onSubmit={onSubmit}>
            <h3 className="font-semibold">Employee</h3>
            <Field label="Employee no"><input name="employeeNo" className="input" required /></Field>
            <Field label="Full name"><input name="fullName" className="input" required /></Field>
            <Field label="Email"><input name="email" className="input" required /></Field>
            <Field label="Phone"><input name="phone" className="input" /></Field>
            <Field label="Position"><input name="position" className="input" required /></Field>
            <Field label="Salary"><input name="salary" type="number" className="input" required /></Field>
            <Field label="Hire date"><input name="hireDate" type="date" className="input" required /></Field>
            <Field label="Department">
              <select name="departmentId" className="input">{depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
            </Field>
            <button className="btn-primary">Save employee</button>
          </form>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const d = Object.fromEntries(new FormData(e.currentTarget).entries());
              post('/attendance', d);
            }}
          >
            <h3 className="font-semibold">Attendance</h3>
            <Field label="Employee">
              <select name="employeeId" className="input">{employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}</select>
            </Field>
            <Field label="Date"><input name="date" type="date" className="input" required /></Field>
            <Field label="Status">
              <select name="status" className="input">
                <option>PRESENT</option>
                <option>ABSENT</option>
                <option>LEAVE</option>
              </select>
            </Field>
            <button className="btn-primary w-full">Save attendance</button>
          </form>
          <form className="space-y-3" onSubmit={requestLeave}>
            <h3 className="font-semibold">Leave</h3>
            <p className="text-sm text-roast-600">
              Yearly allowance is 16.5 days. Days are taken from the date range, or you can enter a half day such as 0.5. A report document is optional.
            </p>
            {formError ? <p className="text-sm text-rose-700">{formError}</p> : null}
            <Field label="Employee">
              <select
                name="employeeId"
                className="input"
                value={leaveEmployeeId}
                onChange={(event) => setLeaveEmployeeId(event.target.value)}
                required
              >
                {employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}
              </select>
            </Field>
            {leaveBalances?.balances?.find((b) => b.employeeId === leaveEmployeeId) ? (
              <p className="text-sm">
                {daysLabel(leaveBalances.balances.find((b) => b.employeeId === leaveEmployeeId).remaining)} days left in {leaveBalances.year}.
              </p>
            ) : null}
            <Field label="Type">
              <select name="type" className="input" defaultValue="Annual">
                <option>Annual</option>
                <option>Sick</option>
                <option>Other</option>
              </select>
            </Field>
            <Field label="Start"><input name="startDate" type="date" className="input" required /></Field>
            <Field label="End"><input name="endDate" type="date" className="input" required /></Field>
            <Field label="Days (optional)">
              <input name="days" type="number" min="0.5" step="0.5" className="input" placeholder="Calculated from dates" />
            </Field>
            <Field label="Reason"><input name="reason" className="input" /></Field>
            <Field label="Report document"><input name="report" type="file" className="input" /></Field>
            <button className="btn-primary w-full">Request leave</button>
          </form>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const d = Object.fromEntries(new FormData(e.currentTarget).entries());
              post('/shifts', d);
            }}
          >
            <h3 className="font-semibold">Shift</h3>
            <Field label="Employee">
              <select name="employeeId" className="input">{employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}</select>
            </Field>
            <Field label="Date"><input name="date" type="date" className="input" required /></Field>
            <Field label="Start"><input name="startTime" className="input" defaultValue="08:00" /></Field>
            <Field label="End"><input name="endTime" className="input" defaultValue="17:00" /></Field>
            <Field label="Location"><input name="location" className="input" /></Field>
            <button className="btn-primary w-full">Save shift</button>
          </form>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const d = Object.fromEntries(new FormData(e.currentTarget).entries());
              post('/assignments', { ...d, dueDate: d.dueDate || undefined });
            }}
          >
            <h3 className="font-semibold">Assignment</h3>
            <Field label="Employee">
              <select name="employeeId" className="input">{employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}</select>
            </Field>
            <Field label="Title"><input name="title" className="input" required /></Field>
            <Field label="Details"><input name="details" className="input" /></Field>
            <Field label="Due"><input name="dueDate" type="date" className="input" /></Field>
            <button className="btn-primary w-full">Save assignment</button>
          </form>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const d = Object.fromEntries(new FormData(e.currentTarget).entries());
              post('/evaluations', { ...d, score: Number(d.score) });
            }}
          >
            <h3 className="font-semibold">Performance evaluation</h3>
            <Field label="Employee">
              <select name="employeeId" className="input">{employees.map((emp) => <option key={emp.id} value={emp.id}>{emp.fullName}</option>)}</select>
            </Field>
            <Field label="Period"><input name="period" className="input" required /></Field>
            <Field label="Score"><input name="score" type="number" step="0.1" className="input" required /></Field>
            <Field label="Comments"><input name="comments" className="input" /></Field>
            <button className="btn-primary w-full">Save evaluation</button>
          </form>
        </div>
      </Modal>
    </div>
  );
}
