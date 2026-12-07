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
import { useLanguage } from '@/providers/LanguageProvider';
import type { RootState } from '@/store';

const ITEMS = [
  { href: '/employer/dashboard', vi: 'Tổng quan & Công ty', en: 'Overview & Company', icon: <DashboardOutlined /> },
  { href: '/employer/jobs', vi: 'Tin tuyển dụng', en: 'Job postings', icon: <ProfileOutlined /> },
  { href: '/employer/jobs/new', vi: 'Đăng tin mới', en: 'Post a job', icon: <FileAddOutlined /> },
  { href: '/employer/candidates', vi: 'Hồ sơ ứng tuyển', en: 'Applications', icon: <TeamOutlined /> },
  { href: '/employer/suggestions', vi: 'Gợi ý ứng viên (105đ)', en: 'Candidate match (105pt)', icon: <BulbOutlined /> },
  { href: '/employer/upgrade', vi: 'Nâng cấp gói VNPay', en: 'Upgrade via VNPay', icon: <CrownOutlined /> },
  { href: '/market-insights', vi: 'Xu hướng thị trường', en: 'Market insights', icon: <BarChartOutlined /> },
];

export default function EmployerNav() {
  const { tr } = useLanguage();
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
    <aside className={`emp-subnav${collapsed ? ' is-collapsed' : ''}`} aria-label={tr('Điều hướng Nhà tuyển dụng', 'Employer navigation')}>
      <div className="emp-subnav__header">
        {!collapsed && <span className="emp-subnav__heading">{tr('Quản lý tuyển dụng', 'Recruitment hub')}</span>}
        <Button
          type="text"
          size="small"
          icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          onClick={() => setCollapsed((prev) => !prev)}
          aria-label={collapsed ? tr('Mở rộng thanh điều hướng', 'Expand sidebar') : tr('Thu gọn thanh điều hướng', 'Collapse sidebar')}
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
          const label = tr(item.vi, item.en);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onMouseEnter={() => router.prefetch(item.href)}
              onClick={() => {
                if (collapsed) setCollapsed(false);
              }}
              className={`site-nav__link${active ? ' is-active' : ''}`}
              title={collapsed ? label : undefined}
            >
              {item.icon}
              {!collapsed && <span>{label}</span>}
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
