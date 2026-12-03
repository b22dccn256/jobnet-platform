'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button, Form, Input, Result, message } from 'antd';
import { LockOutlined } from '@ant-design/icons';
import AuthShell from '@/components/common/AuthShell';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { authService } from '@/services/auth.service';

function ResetPasswordForm() {
  const { tr } = useLanguage();
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get('token') || '';
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const onFinish = async (values: { newPassword: string }) => {
    try {
      setLoading(true);
      await authService.resetPassword(token, values.newPassword);
      setSuccess(true);
      message.success(tr('Đặt lại mật khẩu thành công!', 'Password reset successfully!'));
    } catch (err) {
      message.error(
        getErrorMessage(err, tr('Mã xác thực không hợp lệ hoặc đã hết hạn', 'Invalid or expired token')),
      );
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <Result
        status="warning"
        title={tr('Thiếu mã xác thực', 'Missing verification token')}
        subTitle={tr(
          'Đường dẫn không hợp lệ. Vui lòng yêu cầu lại email đặt lại mật khẩu.',
          'Invalid link. Please request a new password reset email.',
        )}
        extra={
          <Link href="/forgot-password">
            <Button type="primary">{tr('Yêu cầu lại', 'Request again')}</Button>
          </Link>
        }
      />
    );
  }

  if (success) {
    return (
      <Result
        status="success"
        title={tr('Đổi mật khẩu thành công', 'Password updated')}
        subTitle={tr('Vui lòng đăng nhập lại bằng mật khẩu mới của bạn.', 'Please sign in with your new password.')}
        extra={
          <Button type="primary" onClick={() => router.push('/login')}>
            {tr('Đăng nhập ngay', 'Sign in now')}
          </Button>
        }
      />
    );
  }

  return (
    <>
      <div className="auth-card__head">
        <h2 className="auth-card__title">{tr('Thiết lập mật khẩu mới', 'Set a new password')}</h2>
        <p className="auth-card__subtitle">
          {tr('Nhập mật khẩu mới tối thiểu 6 ký tự', 'Enter a new password of at least 6 characters')}
        </p>
      </div>

      <Form layout="vertical" onFinish={onFinish} requiredMark={false} size="large">
        <Form.Item
          name="newPassword"
          label={tr('Mật khẩu mới', 'New password')}
          rules={[
            { required: true, message: tr('Vui lòng nhập mật khẩu mới', 'Please enter a new password') },
            { min: 6, message: tr('Tối thiểu 6 ký tự', 'At least 6 characters') },
          ]}
        >
          <Input.Password prefix={<LockOutlined style={{ color: '#94a3b8' }} />} />
        </Form.Item>

        <Form.Item
          name="confirmPassword"
          label={tr('Xác nhận mật khẩu', 'Confirm password')}
          dependencies={['newPassword']}
          rules={[
            { required: true, message: tr('Vui lòng nhập lại mật khẩu', 'Please confirm your password') },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('newPassword') === value) return Promise.resolve();
                return Promise.reject(
                  new Error(tr('Mật khẩu xác nhận không khớp', 'Passwords do not match')),
                );
              },
            }),
          ]}
        >
          <Input.Password prefix={<LockOutlined style={{ color: '#94a3b8' }} />} />
        </Form.Item>

        <Button type="primary" htmlType="submit" loading={loading} block size="large">
          {tr('Cập nhật mật khẩu', 'Update password')}
        </Button>
      </Form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense fallback={<div>Loading...</div>}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
