'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button, Tag } from 'antd';
import {
  AuditOutlined,
  BarChartOutlined,
  CrownOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { usePendingPath } from '@/components/common/RouteProgressBar';
import { useLanguage } from '@/providers/LanguageProvider';

const ITEMS = [
  { href: '/admin/reports', vi: 'Báo cáo & Doanh thu', en: 'Reports & Revenue', icon: <BarChartOutlined /> },
  { href: '/admin/jobs-moderation', vi: 'Kiểm duyệt tin đăng', en: 'Job Moderation', icon: <AuditOutlined /> },
  { href: '/admin/users', vi: 'Người dùng & Phân quyền', en: 'Users & Roles', icon: <TeamOutlined /> },
  { href: '/admin/packages', vi: 'Gói dịch vụ Premium', en: 'Premium Packages', icon: <CrownOutlined /> },
];

export default function AdminNav() {
  const { tr } = useLanguage();
  const pathname = usePathname();
  const pendingPath = usePendingPath();
  const activePath = pendingPath || pathname;
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside className={`emp-subnav${collapsed ? ' is-collapsed' : ''}`} aria-label="Điều hướng Quản trị">
      <div className="emp-subnav__header">
        {!collapsed && <span className="emp-subnav__heading">Quản trị hệ thống</span>}
        <Button
          type="text"
          size="small"
          icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
          className="emp-subnav__collapse-btn"
        />
      </div>

      <div className="emp-subnav__links">
        {ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            prefetch={true}
            onMouseEnter={() => router.prefetch(item.href)}
            className={`site-nav__link${activePath === item.href ? ' is-active' : ''}`}
            title={collapsed ? tr(item.vi, item.en) : undefined}
          >
            {item.icon}
            {!collapsed && <span>{tr(item.vi, item.en)}</span>}
          </Link>
        ))}
      </div>

      {!collapsed && (
        <div className="emp-subnav__footer">
          <Tag color="volcano" style={{ margin: 0 }}>
            {tr('Quản trị hệ thống', 'System Admin')}
          </Tag>
        </div>
      )}
    </aside>
  );
}
