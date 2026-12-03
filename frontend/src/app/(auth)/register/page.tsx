'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, Divider, Form, Input, message } from 'antd';
import {
  BankOutlined,
  LockOutlined,
  MailOutlined,
  PhoneOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { useDispatch } from 'react-redux';
import AuthShell from '@/components/common/AuthShell';
import { startRouteProgress } from '@/components/common/RouteProgressBar';
import { getErrorMessage } from '@/lib/error';
import { HOME_BY_ROLE } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { authService, type RegisterPayload } from '@/services/auth.service';
import { setSession } from '@/store/authSlice';

function RegisterFormContent() {
  const { tr } = useLanguage();
  const searchParams = useSearchParams();
  const initialRole = searchParams.get('role') === 'employer' ? 'employer' : 'candidate';
  const [role, setRole] = useState<'candidate' | 'employer'>(initialRole);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const dispatch = useDispatch();

  const onFinish = async (values: Omit<RegisterPayload, 'role'>) => {
    try {
      setLoading(true);
      const res = await authService.register({ ...values, role });
      const data = res.data as {
        id: string;
        email: string;
        fullName?: string;
        role: 'candidate' | 'employer';
        accessToken?: string;
      };
      if (data.accessToken) {
        dispatch(
          setSession({
            accessToken: data.accessToken,
            user: { id: data.id, email: data.email, fullName: data.fullName, role: data.role },
          }),
        );
      }
      message.success(tr('Đăng ký tài khoản thành công!', 'Account created successfully!'));
      const target = HOME_BY_ROLE[role];
      startRouteProgress(target);
      router.push(target);
    } catch (err) {
      message.error(
        getErrorMessage(err, tr('Đăng ký thất bại, email có thể đã tồn tại', 'Registration failed, email may already exist')),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="auth-card__head">
        <h2 className="auth-card__title">{tr('Tạo tài khoản mới', 'Create new account')}</h2>
        <p className="auth-card__subtitle">
          {tr('Chọn vai trò phù hợp để bắt đầu cùng JobNet', 'Choose your role to get started with JobNet')}
        </p>
      </div>

      <div className="role-selector" style={{ marginBottom: 20 }}>
        <button
          type="button"
          className={`role-option${role === 'candidate' ? ' is-active' : ''}`}
          onClick={() => setRole('candidate')}
        >
          <UserOutlined className="role-option__icon" />
          <span className="role-option__title">{tr('Ứng viên', 'Candidate')}</span>
          <span className="role-option__desc">{tr('Tạo CV, tìm việc & chat AI', 'Build CV, search jobs & AI chat')}</span>
        </button>
        <button
          type="button"
          className={`role-option${role === 'employer' ? ' is-active' : ''}`}
          onClick={() => setRole('employer')}
        >
          <BankOutlined className="role-option__icon" />
          <span className="role-option__title">{tr('Nhà tuyển dụng', 'Employer')}</span>
          <span className="role-option__desc">{tr('Đăng tin & gợi ý ứng viên', 'Post jobs & match candidates')}</span>
        </button>
      </div>

      <Form layout="vertical" onFinish={onFinish} requiredMark={false} size="large">
        <div className="form-grid-2">
          <Form.Item
            name="fullName"
            label={tr('Họ và tên', 'Full name')}
            rules={[{ required: true, message: tr('Nhập họ tên', 'Enter full name') }]}
          >
            <Input prefix={<UserOutlined style={{ color: '#94a3b8' }} />} placeholder={tr('Nguyễn Văn A', 'Jane Doe')} />
          </Form.Item>
          <Form.Item name="phone" label={tr('Số điện thoại', 'Phone number')}>
            <Input prefix={<PhoneOutlined style={{ color: '#94a3b8' }} />} placeholder="0912345678" />
          </Form.Item>
        </div>

        <Form.Item
          name="email"
          label="Email"
          rules={[
            { required: true, message: tr('Nhập email', 'Enter email') },
            { type: 'email', message: tr('Email không hợp lệ', 'Invalid email address') },
          ]}
        >
          <Input prefix={<MailOutlined style={{ color: '#94a3b8' }} />} placeholder="name@example.com" />
        </Form.Item>

        <Form.Item
          name="password"
          label={tr('Mật khẩu', 'Password')}
          rules={[
            { required: true, message: tr('Nhập mật khẩu', 'Enter password') },
            { min: 6, message: tr('Tối thiểu 6 ký tự', 'At least 6 characters') },
          ]}
        >
          <Input.Password
            prefix={<LockOutlined style={{ color: '#94a3b8' }} />}
            placeholder={tr('Tối thiểu 6 ký tự', 'At least 6 characters')}
          />
        </Form.Item>

        <Button type="primary" htmlType="submit" loading={loading} block size="large">
          {tr('Đăng ký tài khoản', 'Create Account')}
        </Button>
      </Form>

      <Divider plain>{tr('hoặc', 'or')}</Divider>

      <p className="auth-card__footer">
        {tr('Đã có tài khoản?', 'Already have an account?')}{' '}
        <Link href="/login">{tr('Đăng nhập', 'Sign in')}</Link>
      </p>
    </>
  );
}

export default function RegisterPage() {
  return (
    <AuthShell>
      <Suspense fallback={<div>Đang tải...</div>}>
        <RegisterFormContent />
      </Suspense>
    </AuthShell>
  );
}
