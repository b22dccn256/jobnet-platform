'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Tag } from 'antd';
import {
  AppstoreOutlined,
  AuditOutlined,
  BarChartOutlined,
  CrownOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { usePendingPath } from '@/components/common/RouteProgressBar';
import { useLanguage } from '@/providers/LanguageProvider';

const ITEMS = [
  { href: '/admin/reports', vi: 'Báo cáo & Doanh thu', en: 'Reports & Revenue', icon: <BarChartOutlined /> },
  { href: '/admin/jobs-moderation', vi: 'Kiểm duyệt tin đăng', en: 'Job Moderation', icon: <AuditOutlined /> },
  { href: '/admin/categories', vi: 'Danh mục việc làm', en: 'Job Categories', icon: <AppstoreOutlined /> },
  { href: '/admin/users', vi: 'Người dùng & Phân quyền', en: 'Users & Roles', icon: <TeamOutlined /> },
  { href: '/admin/packages', vi: 'Gói dịch vụ Premium', en: 'Premium Packages', icon: <CrownOutlined /> },
];

export default function AdminNav() {
  const { tr } = useLanguage();
  const pathname = usePathname();
  const pendingPath = usePendingPath();
  const activePath = pendingPath || pathname;
  const router = useRouter();

  return (
    <div className="emp-subnav">
      <div className="emp-subnav__links">
        {ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            onMouseEnter={() => router.prefetch(item.href)}
            className={`site-nav__link${activePath === item.href ? ' is-active' : ''}`}
          >
            {item.icon}
            <span>{tr(item.vi, item.en)}</span>
          </Link>
        ))}
      </div>
      <Tag color="volcano" style={{ margin: 0 }}>
        {tr('Quản trị hệ thống', 'System Admin')}
      </Tag>
    </div>
  );
}
