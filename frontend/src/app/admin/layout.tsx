import type { ReactNode } from 'react';
import AdminNav from '@/components/admin/AdminNav';
import WorkspaceContent from '@/components/common/WorkspaceContent';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="container section">
      <AdminNav />
      <WorkspaceContent prefix="/admin/">{children}</WorkspaceContent>
    </div>
  );
}
