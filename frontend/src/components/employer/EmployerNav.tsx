'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Button, Tag } from 'antd';
import {
  BarChartOutlined,
  BulbOutlined,
  CrownOutlined,
  DashboardOutlined,
  FileAddOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  ProfileOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { usePendingPath } from '@/components/common/RouteProgressBar';
import type { RootState } from '@/store';

const ITEMS = [
  { href: '/employer/dashboard', label: 'Tổng quan & Công ty', icon: <DashboardOutlined /> },
  { href: '/employer/jobs', label: 'Tin tuyển dụng', icon: <ProfileOutlined /> },
  { href: '/employer/jobs/new', label: 'Đăng tin mới', icon: <FileAddOutlined /> },
  { href: '/employer/candidates', label: 'Hồ sơ ứng tuyển', icon: <TeamOutlined /> },
  { href: '/employer/suggestions', label: 'Gợi ý ứng viên (105đ)', icon: <BulbOutlined /> },
  { href: '/employer/upgrade', label: 'Nâng cấp gói VNPay', icon: <CrownOutlined /> },
  { href: '/market-insights', label: 'Xu hướng thị trường', icon: <BarChartOutlined /> },
];

export default function EmployerNav() {
  const pathname = usePathname();
  const pendingPath = usePendingPath();
  const activePath = pendingPath || pathname;
  const router = useRouter();
  const company = useSelector((state: RootState) => state.auth.company);
  const [mounted, setMounted] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <aside className={`emp-subnav${collapsed ? ' is-collapsed' : ''}`} aria-label="Điều hướng Nhà tuyển dụng">
      <div className="emp-subnav__header">
        {!collapsed && <span className="emp-subnav__heading">Quản lý tuyển dụng</span>}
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
        {ITEMS.map((item) => {
          const active =
            item.href === '/employer/jobs'
              ? activePath === '/employer/jobs' ||
                (activePath.startsWith('/employer/jobs/') && activePath !== '/employer/jobs/new')
              : activePath === item.href || activePath.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onMouseEnter={() => router.prefetch(item.href)}
              className={`site-nav__link${active ? ' is-active' : ''}`}
              title={collapsed ? item.label : undefined}
            >
              {item.icon}
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </div>

      {mounted && company?.name && !collapsed && (
        <div className="emp-subnav__footer">
          <Tag color="blue" style={{ margin: 0, whiteSpace: 'normal', lineHeight: 1.4 }}>
            {company.name}
          </Tag>
        </div>
      )}
    </aside>
  );
}
