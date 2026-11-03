'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { getUser } from '@/lib/api';
import { EmployeeProfile } from '@/components/EmployeeProfile';
import { PageHeader } from '@/components/ui';

export default function EmployeeDetailPage() {
  const params = useParams<{ id: string }>();
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    setRole(getUser()?.role || null);
  }, []);

  return (
    <div>
      <PageHeader
        title="Employee profile"
        subtitle="Staff details, HR documents, and login role"
        action={<Link href="/employees" className="btn-ghost">Back to employees</Link>}
      />
      <EmployeeProfile employeeId={params.id} role={role} />
    </div>
  );
}
