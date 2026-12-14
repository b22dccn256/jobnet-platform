'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Button, Card, Result, Skeleton } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import { useSelector } from 'react-redux';
import { HOME_BY_ROLE, ROLE_LABEL } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import type { RootState } from '@/store';
import type { UserRole } from '@/types';

const ROLE_LABEL_EN: Record<UserRole, string> = {
  candidate: 'Candidate',
  employer: 'Employer',
  admin: 'Admin',
};

const AREA_LABEL: Record<UserRole, { vi: string; en: string }> = {
  candidate: { vi: 'Ứng viên', en: 'Candidate' },
  employer: { vi: 'Nhà tuyển dụng', en: 'Employer' },
  admin: { vi: 'Quản trị viên', en: 'Administrator' },
};

export default function RoleGuard({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: ReactNode;
}) {
  const { lang, tr } = useLanguage();
  const { user, accessToken, hydrated } = useSelector((state: RootState) => state.auth);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || !hydrated) {
    return (
      <div className="container section">
        <Card style={{ borderRadius: 16 }}>
          <Skeleton active paragraph={{ rows: 4 }} />
        </Card>
      </div>
    );
  }

  const requiredNames = allowedRoles
    .map((r) => (lang === 'EN' ? AREA_LABEL[r].en : AREA_LABEL[r].vi))
    .join(' / ');

  if (!accessToken || !user) {
    return (
      <div className="container section">
        <Card style={{ borderRadius: 16, maxWidth: 620, margin: '24px auto' }}>
          <Result
            icon={<LockOutlined style={{ color: '#2563eb' }} />}
            title={tr('Yêu cầu đăng nhập', 'Sign in required')}
            subTitle={tr(
              `Khu vực này dành riêng cho tài khoản ${requiredNames}. Vui lòng đăng nhập để tiếp tục.`,
              `This area is restricted to ${requiredNames} accounts. Please sign in to continue.`,
            )}
            extra={[
              <Link key="login" href="/login">
                <Button type="primary" size="large">
                  {tr('Đăng nhập ngay', 'Sign in now')}
                </Button>
              </Link>,
              <Link key="home" href="/">
                <Button size="large">{tr('Về trang chủ', 'Back to Home')}</Button>
              </Link>,
            ]}
          />
        </Card>
      </div>
    );
  }

  if (!allowedRoles.includes(user.role)) {
    const currentRoleName = lang === 'EN' ? ROLE_LABEL_EN[user.role] : ROLE_LABEL[user.role];
    const myHome = HOME_BY_ROLE[user.role] || '/';

    return (
      <div className="container section">
        <Card style={{ borderRadius: 16, maxWidth: 640, margin: '24px auto' }}>
          <Result
            status="403"
            title={tr('Không có quyền truy cập', 'Access restricted')}
            subTitle={tr(
              `Bạn đang đăng nhập với vai trò ${currentRoleName}. Trang này chỉ dành cho vai trò ${requiredNames}.`,
              `You are signed in as ${currentRoleName}. This page is only accessible to ${requiredNames} accounts.`,
            )}
            extra={[
              <Link key="workspace" href={myHome}>
                <Button type="primary" size="large">
                  {tr('Về không gian làm việc của tôi', 'Go to my workspace')}
                </Button>
              </Link>,
              <Link key="home" href="/">
                <Button size="large">{tr('Về trang chủ', 'Back to Home')}</Button>
              </Link>,
            ]}
          />
        </Card>
      </div>
    );
  }

  return <>{children}</>;
}
