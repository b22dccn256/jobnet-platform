import type { ReactNode } from 'react';
import EmployerNav from '@/components/employer/EmployerNav';
import RoleGuard from '@/components/common/RoleGuard';
import WorkspaceContent from '@/components/common/WorkspaceContent';

export default function EmployerLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard allowedRoles={['employer']}>
      <div className="container section">
        <EmployerNav />
        <WorkspaceContent prefix="/employer/">{children}</WorkspaceContent>
      </div>
    </RoleGuard>
  );
}
