'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useDispatch, useSelector } from 'react-redux';
import { Avatar, Button, Drawer, Dropdown, Form, Input, Modal, message, type MenuProps } from 'antd';
import {
  BankOutlined,
  BarChartOutlined,
  CheckCircleOutlined,
  DashboardOutlined,
  FileTextOutlined,
  GlobalOutlined,
  HeartOutlined,
  KeyOutlined,
  LogoutOutlined,
  MenuOutlined,
  ProfileOutlined,
  RobotOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { useMutation } from '@tanstack/react-query';
import type { RootState } from '@/store';
import { logout } from '@/store/authSlice';
import { getErrorMessage } from '@/lib/error';
import { ROLE_LABEL } from '@/lib/format';
import { authService } from '@/services/auth.service';
import { useLanguage } from '@/providers/LanguageProvider';
import NotificationBell from '@/components/common/NotificationBell';
import { startRouteProgress, usePendingPath } from '@/components/common/RouteProgressBar';
import type { UserRole } from '@/types';

interface NavItem {
  href: string;
  vi: string;
  en: string;
  icon: ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/jobs', vi: 'Việc làm', en: 'Jobs', icon: <SearchOutlined /> },
  { href: '/companies', vi: 'Công ty', en: 'Companies', icon: <BankOutlined /> },
  { href: '/chatbot', vi: 'Trợ lý AI', en: 'AI Assistant', icon: <RobotOutlined /> },
  { href: '/market-insights', vi: 'Thị trường', en: 'Market Insights', icon: <BarChartOutlined /> },
];

const ROLE_LINKS: Record<UserRole, NavItem[]> = {
  candidate: [
    { href: '/cv', vi: 'Hồ sơ CV của tôi', en: 'My CV Profile', icon: <FileTextOutlined /> },
    { href: '/recommended', vi: 'Việc làm gợi ý', en: 'Recommended Jobs', icon: <SearchOutlined /> },
    { href: '/applied', vi: 'Việc đã ứng tuyển', en: 'Applied Jobs', icon: <CheckCircleOutlined /> },
    { href: '/saved', vi: 'Việc & Công ty đã lưu', en: 'Saved Jobs & Companies', icon: <HeartOutlined /> },
  ],
  employer: [
    { href: '/employer/dashboard', vi: 'Bảng điều khiển', en: 'Dashboard', icon: <DashboardOutlined /> },
    { href: '/employer/jobs', vi: 'Tin tuyển dụng', en: 'Job Postings', icon: <ProfileOutlined /> },
  ],
  admin: [{ href: '/admin/reports', vi: 'Trang quản trị', en: 'Admin Portal', icon: <DashboardOutlined /> }],
};

const ROLE_LABEL_EN: Record<UserRole, string> = {
  candidate: 'Candidate',
  employer: 'Employer',
  admin: 'Admin',
};

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AppHeader() {
  const pathname = usePathname();
  const pendingPath = usePendingPath();
  const activePathname = pendingPath || pathname;
  const router = useRouter();
  const dispatch = useDispatch();
  const { lang, setLang, tr } = useLanguage();
  const { user, accessToken, hydrated } = useSelector((state: RootState) => state.auth);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordForm] = Form.useForm();
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const changePasswordMutation = useMutation({
    mutationFn: (v: { oldPassword: string; newPassword: string }) =>
      authService.changePassword(v.oldPassword, v.newPassword),
    onSuccess: () => {
      message.success(tr('Đã đổi mật khẩu thành công', 'Password changed successfully'));
      passwordForm.resetFields();
      setPasswordModalOpen(false);
    },
    onError: (err) =>
      message.error(getErrorMessage(err, tr('Không thể đổi mật khẩu', 'Could not change password'))),
  });

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  // Gently warm primary navigation routes during browser idle so tab switches stay crisp.
  useEffect(() => {
    const timers: number[] = [];
    const routes = NAV_ITEMS.map((i) => i.href).filter((href) => href !== pathname);
    routes.forEach((href, index) => {
      const id = window.setTimeout(() => {
        router.prefetch(href);
      }, 600 + index * 450);
      timers.push(id);
    });
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [router]); // eslint-disable-line react-hooks/exhaustive-deps

  const isLoggedIn = Boolean(mounted && hydrated && accessToken && user);
  const displayName = user?.fullName || user?.email || '';
  const initial = (displayName || 'U').charAt(0).toUpperCase();

  const go = (href: string) => {
    setDrawerOpen(false);
    startRouteProgress(href);
    router.push(href);
  };

  const handleLogout = () => {
    dispatch(logout());
    go('/login');
  };

  const userMenuItems: MenuProps['items'] = user
    ? [
        ...ROLE_LINKS[user.role].map((item) => ({
          key: item.href,
          icon: item.icon,
          label: <Link href={item.href}>{tr(item.vi, item.en)}</Link>,
        })),
        {
          key: 'change-password',
          icon: <KeyOutlined />,
          label: tr('Đổi mật khẩu', 'Change password'),
          onClick: () => setPasswordModalOpen(true),
        },
        { type: 'divider' as const },
        {
          key: 'logout',
          icon: <LogoutOutlined />,
          label: tr('Đăng xuất', 'Sign out'),
          danger: true,
          onClick: handleLogout,
        },
      ]
    : [];

  return (
    <header className={`site-header${scrolled ? ' is-scrolled' : ''}`}>
      <div className="container site-header__inner">
        <Link href="/" className="site-logo" aria-label={tr('JobNet – Trang chủ', 'JobNet – Home')}>
          JobNet<span>.</span>
        </Link>

        <nav className="site-nav" aria-label={tr('Điều hướng chính', 'Main navigation')}>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onMouseEnter={() => router.prefetch(item.href)}
              className={`site-nav__link${isActivePath(activePathname, item.href) ? ' is-active' : ''}`}
            >
              {item.icon}
              <span>{tr(item.vi, item.en)}</span>
            </Link>
          ))}
        </nav>

        <div className="site-header__actions">
          <div className="header-lang" role="group" aria-label={tr('Chọn ngôn ngữ', 'Select language')}>
            <GlobalOutlined className="header-lang__icon" />
            <button
              type="button"
              className={lang === 'VI' ? 'is-active' : ''}
              aria-pressed={lang === 'VI'}
              onClick={() => setLang('VI')}
            >
              VI
            </button>
            <span className="header-lang__sep">/</span>
            <button
              type="button"
              className={lang === 'EN' ? 'is-active' : ''}
              aria-pressed={lang === 'EN'}
              onClick={() => setLang('EN')}
            >
              EN
            </button>
          </div>

          {!mounted || !hydrated ? (
            <span className="site-header__placeholder" aria-hidden />
          ) : isLoggedIn && user ? (
            <>
              <span className="site-header__employer">
                {user.role === 'employer' ? (
                  <Button
                    type="primary"
                    size="small"
                    icon={<DashboardOutlined />}
                    onClick={() => go('/employer/dashboard')}
                  >
                    {tr('Kênh Tuyển dụng', 'Employer Hub')}
                  </Button>
                ) : user.role === 'admin' ? (
                  <Button
                    type="primary"
                    size="small"
                    icon={<DashboardOutlined />}
                    onClick={() => go('/admin/reports')}
                  >
                    {tr('Trang Quản trị', 'Admin Portal')}
                  </Button>
                ) : (
                  <Button
                    size="small"
                    icon={<FileTextOutlined />}
                    onClick={() => go('/cv')}
                  >
                    {tr('Hồ sơ CV', 'My CV')}
                  </Button>
                )}
              </span>
              <NotificationBell enabled={isLoggedIn} />
              <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
                <button
                  type="button"
                  className="header-user"
                  aria-label={tr('Mở menu tài khoản', 'Open account menu')}
                >
                  <Avatar size={34} style={{ backgroundColor: '#2563eb', flexShrink: 0 }}>
                    {initial}
                  </Avatar>
                  <span className="header-user__meta">
                    <span className="header-user__name">{displayName}</span>
                    <span className="header-user__role">
                      {lang === 'EN' ? ROLE_LABEL_EN[user.role] : ROLE_LABEL[user.role]}
                    </span>
                  </span>
                </button>
              </Dropdown>
            </>
          ) : (
            <div className="site-header__auth">
              <Button type="text" onClick={() => go('/login')}>
                {tr('Đăng nhập', 'Sign in')}
              </Button>
              <span className="site-header__register">
                <Button type="primary" onClick={() => go('/register')}>
                  {tr('Đăng ký', 'Sign up')}
                </Button>
              </span>
              <span className="site-header__employer">
                <Button onClick={() => go('/register?role=employer')}>
                  {tr('Nhà tuyển dụng', 'For Employers')}
                </Button>
              </span>
            </div>
          )}

          <span className="site-header__burger">
            <Button
              type="text"
              icon={<MenuOutlined style={{ fontSize: 18 }} />}
              aria-label="Mở menu điều hướng"
              onClick={() => setDrawerOpen(true)}
            />
          </span>
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        placement="right"
        width={320}
        rootClassName="mobile-drawer"
        title={
          <span className="site-logo">
            JobNet<span>.</span>
          </span>
        }
      >
        {isLoggedIn && user && (
          <div className="drawer-user">
            <Avatar size={40} style={{ backgroundColor: '#2563eb', flexShrink: 0 }}>
              {initial}
            </Avatar>
            <div className="drawer-user__meta">
              <span className="drawer-user__name">{displayName}</span>
              <span className="drawer-user__role">
                {lang === 'EN' ? ROLE_LABEL_EN[user.role] : ROLE_LABEL[user.role]}
              </span>
            </div>
          </div>
        )}

        <p className="drawer-section-title">{tr('Khám phá', 'Explore')}</p>
        <nav className="drawer-nav" aria-label={tr('Điều hướng di động', 'Mobile navigation')}>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              className={`drawer-nav__link${isActivePath(activePathname, item.href) ? ' is-active' : ''}`}
            >
              {item.icon}
              <span>{tr(item.vi, item.en)}</span>
            </Link>
          ))}
        </nav>

        {isLoggedIn && user ? (
          <>
            <p className="drawer-section-title">{tr('Tài khoản', 'Account')}</p>
            <nav className="drawer-nav" aria-label={tr('Tài khoản', 'Account')}>
              {ROLE_LINKS[user.role].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`drawer-nav__link${isActivePath(pathname, item.href) ? ' is-active' : ''}`}
                >
                  {item.icon}
                  <span>{tr(item.vi, item.en)}</span>
                </Link>
              ))}
            </nav>
            <div className="drawer-actions">
              <Button
                block
                size="large"
                icon={<KeyOutlined />}
                onClick={() => {
                  setDrawerOpen(false);
                  setPasswordModalOpen(true);
                }}
              >
                {tr('Đổi mật khẩu', 'Change password')}
              </Button>
              <Button danger block size="large" icon={<LogoutOutlined />} onClick={handleLogout}>
                {tr('Đăng xuất', 'Sign out')}
              </Button>
            </div>
          </>
        ) : (
          <div className="drawer-actions">
            <Button type="primary" block size="large" onClick={() => go('/register')}>
              {tr('Đăng ký tài khoản', 'Create account')}
            </Button>
            <Button block size="large" onClick={() => go('/login')}>
              {tr('Đăng nhập', 'Sign in')}
            </Button>
            <Button block size="large" type="dashed" onClick={() => go('/register?role=employer')}>
              {tr('Dành cho nhà tuyển dụng', 'For Employers')}
            </Button>
          </div>
        )}
      </Drawer>

      {mounted && (
        <Modal
          title={tr('Đổi mật khẩu tài khoản', 'Change account password')}
          open={passwordModalOpen}
          onCancel={() => {
            setPasswordModalOpen(false);
            passwordForm.resetFields();
          }}
          onOk={() => passwordForm.submit()}
          okText={tr('Cập nhật mật khẩu', 'Update password')}
          cancelText={tr('Hủy', 'Cancel')}
          confirmLoading={changePasswordMutation.isPending}
          destroyOnHidden
        >
          <Form
            form={passwordForm}
            layout="vertical"
            requiredMark={false}
            onFinish={(v) =>
              changePasswordMutation.mutate({
                oldPassword: v.oldPassword,
                newPassword: v.newPassword,
              })
            }
          >
            <Form.Item
              name="oldPassword"
              label={tr('Mật khẩu hiện tại', 'Current password')}
              rules={[{ required: true, message: tr('Nhập mật khẩu hiện tại', 'Enter current password') }]}
            >
              <Input.Password placeholder="••••••••" />
            </Form.Item>
            <Form.Item
              name="newPassword"
              label={tr('Mật khẩu mới', 'New password')}
              rules={[
                { required: true, message: tr('Nhập mật khẩu mới', 'Enter new password') },
                { min: 6, message: tr('Mật khẩu tối thiểu 6 ký tự', 'Minimum 6 characters') },
              ]}
            >
              <Input.Password placeholder="••••••••" />
            </Form.Item>
            <Form.Item
              name="confirmPassword"
              label={tr('Xác nhận mật khẩu mới', 'Confirm new password')}
              dependencies={['newPassword']}
              rules={[
                { required: true, message: tr('Nhập lại mật khẩu mới', 'Confirm new password') },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue('newPassword') === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject(
                      new Error(tr('Mật khẩu xác nhận chưa khớp', 'Passwords do not match')),
                    );
                  },
                }),
              ]}
            >
              <Input.Password placeholder="••••••••" />
            </Form.Item>
          </Form>
        </Modal>
      )}
    </header>
  );
}
