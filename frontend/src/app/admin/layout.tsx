import type { ReactNode } from 'react';
import AdminNav from '@/components/admin/AdminNav';
import RoleGuard from '@/components/common/RoleGuard';
import WorkspaceContent from '@/components/common/WorkspaceContent';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={['admin']}>
      <div className="container section" style={{ maxWidth: 1440 }}>
        <AdminNav />
        <WorkspaceContent prefix="/admin/">{children}</WorkspaceContent>
      </div>
    </RoleGuard>
  );
}
