'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { usePendingPath } from '@/components/common/RouteProgressBar';

export default function WorkspaceContent({
  prefix,
  children,
}: {
  prefix: '/employer/' | '/admin/';
  children: ReactNode;
}) {
  const pathname = usePathname();
  const pendingPath = usePendingPath();
  const isTabPending = Boolean(
    pendingPath && pendingPath !== pathname && pendingPath.startsWith(prefix),
  );

  return (
    <div className="workspace-content">
      {isTabPending ? (
        <div aria-busy="true">
          <div className="app-skeleton-head">
            <div className="app-skeleton app-skeleton--title" />
            <div className="app-skeleton app-skeleton--subtitle" />
          </div>
          <div className="app-skeleton-grid">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="app-skeleton-card">
                <div className="app-skeleton app-skeleton--line" />
                <div className="app-skeleton app-skeleton--line app-skeleton--short" />
                <div className="app-skeleton app-skeleton--line app-skeleton--mid" />
              </div>
            ))}
          </div>
        </div>
      ) : null}
      <div style={isTabPending ? { display: 'none' } : undefined}>{children}</div>
    </div>
  );
}
