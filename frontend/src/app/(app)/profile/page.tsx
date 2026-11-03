'use client';

import { useEffect, useState } from 'react';
import { api, getUser } from '@/lib/api';
import { ROLE_LABELS, normalizeRole } from '@/lib/roles';
import { EmployeeProfile } from '@/components/EmployeeProfile';
import { PageHeader } from '@/components/ui';

export default function ProfilePage() {
  const [user, setUser] = useState<ReturnType<typeof getUser>>(null);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const session = getUser();
    setUser(session);
    api<{ employee: { id: string } | null }>('/auth/profile')
      .then((res) => {
        if (res.employee?.id) setEmployeeId(res.employee.id);
        else if (session?.employeeId) setEmployeeId(session.employeeId);
        else setMissing(true);
      })
      .catch(() => setMissing(true));
  }, []);

  const role = normalizeRole(user?.role);

  return (
    <div>
      <PageHeader
        title="My profile"
        subtitle={role ? `${ROLE_LABELS[role]} · ${user?.email || ''}` : 'Your staff record and HR documents'}
      />
      {employeeId ? (
        <EmployeeProfile employeeId={employeeId} role={user?.role} />
      ) : missing ? (
        <div className="card p-6">
          <p className="font-semibold">{user?.fullName}</p>
          <p className="text-sm text-roast-600">{user?.email}</p>
          <p className="mt-3 text-sm">
            HR has not attached an employee profile to this login yet. Ask HR or an administrator to create your staff record.
          </p>
        </div>
      ) : (
        <p>Loading profile…</p>
      )}
    </div>
  );
}
