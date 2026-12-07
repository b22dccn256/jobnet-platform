import type { ReactNode } from 'react';
import EmployerNav from '@/components/employer/EmployerNav';
import WorkspaceContent from '@/components/common/WorkspaceContent';

export default function EmployerLayout({ children }: { children: ReactNode }) {
  return (
    <div className="container section">
      <EmployerNav />
      <WorkspaceContent prefix="/employer/">{children}</WorkspaceContent>
    </div>
  );
}
