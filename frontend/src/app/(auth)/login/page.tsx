'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Form, Input, message } from 'antd';
import { LockOutlined, MailOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useDispatch } from 'react-redux';
import AuthShell from '@/components/common/AuthShell';
import { startRouteProgress } from '@/components/common/RouteProgressBar';
import { getErrorMessage } from '@/lib/error';
import { HOME_BY_ROLE } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { authService, type LoginPayload } from '@/services/auth.service';
import { employerService } from '@/services/employer.service';
import { setCompany, setSession } from '@/store/authSlice';

const DEMO_ACCOUNTS = [
  { vi: 'Ứng viên', en: 'Candidate', email: 'candidate@jobnet.local' },
  { vi: 'Nhà tuyển dụng', en: 'Employer', email: 'employer@jobnet.local' },
  { vi: 'Quản trị viên', en: 'Admin', email: 'admin@jobnet.local' },
];

export default function LoginPage() {
  const { tr } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm<LoginPayload>();
  const router = useRouter();
  const dispatch = useDispatch();

  const onFinish = async (values: LoginPayload) => {
    try {
      setLoading(true);
      const res = await authService.login(values);
      const data = res.data;
      dispatch(setSession(data));

      if (data.user.role === 'employer') {
        const company = await employerService.getMyCompany().catch(() => null);
        dispatch(setCompany(company));
      }

      message.success(tr('Đăng nhập thành công!', 'Signed in successfully!'));
      const target = HOME_BY_ROLE[data.user.role] || '/jobs';
      startRouteProgress(target);
      router.push(target);
    } catch (err) {
      message.error(getErrorMessage(err, tr('Email hoặc mật khẩu không chính xác', 'Invalid email or password')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="auth-card__head">
        <h2 className="auth-card__title">{tr('Đăng nhập JobNet', 'Sign in to JobNet')}</h2>
        <p className="auth-card__subtitle">{tr('Tiếp tục hành trình nghề nghiệp của bạn', 'Continue your career journey')}</p>
      </div>

      <div className="demo-login-bar">
        <span className="demo-login-bar__label">
          <ThunderboltOutlined /> {tr('Dùng nhanh tài khoản mẫu:', 'Quick demo accounts:')}
        </span>
        <div className="demo-login-bar__pills">
          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.email}
              type="button"
              className="demo-login-pill"
              onClick={() => {
                form.setFieldsValue({ email: acc.email, password: '123456' });
              }}
            >
              {tr(acc.vi, acc.en)}
            </button>
          ))}
        </div>
      </div>

      <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false} size="large">
        <Form.Item
          name="email"
          label={tr('Địa chỉ Email', 'Email address')}
          rules={[
            { required: true, message: tr('Vui lòng nhập email', 'Please enter your email') },
            { type: 'email', message: tr('Email không hợp lệ', 'Invalid email address') },
          ]}
        >
          <Input
            prefix={<MailOutlined style={{ color: '#94a3b8' }} />}
            placeholder="name@example.com"
            autoComplete="email"
          />
        </Form.Item>

        <Form.Item
          name="password"
          label={tr('Mật khẩu', 'Password')}
          rules={[{ required: true, message: tr('Vui lòng nhập mật khẩu', 'Please enter your password') }]}
        >
          <Input.Password
            prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
            placeholder="••••••••"
            autoComplete="current-password"
          />
        </Form.Item>

        <div className="auth-form__forgot">
          <Link href="/forgot-password">{tr('Quên mật khẩu?', 'Forgot password?')}</Link>
        </div>

        <Button type="primary" htmlType="submit" loading={loading} block size="large">
          {tr('Đăng nhập', 'Sign in')}
        </Button>
      </Form>

      <p className="auth-card__footer" style={{ marginTop: 20 }}>
        {tr('Chưa có tài khoản?', "Don't have an account?")}{' '}
        <Link href="/register">{tr('Tạo tài khoản mới', 'Create an account')}</Link>
      </p>
    </AuthShell>
  );
}
