'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Form, Input, Result, message } from 'antd';
import { MailOutlined } from '@ant-design/icons';
import AuthShell from '@/components/common/AuthShell';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { authService } from '@/services/auth.service';

export default function ForgotPasswordPage() {
  const { tr } = useLanguage();
  const [loading, setLoading] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState('');

  const onFinish = async (values: { email: string }) => {
    try {
      setLoading(true);
      await authService.forgotPassword(values.email);
      setSubmittedEmail(values.email);
    } catch (err) {
      message.error(
        getErrorMessage(err, tr('Không thể gửi yêu cầu khôi phục mật khẩu', 'Could not send reset email')),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      {submittedEmail ? (
        <Result
          status="success"
          title={tr('Đã gửi hướng dẫn khôi phục', 'Reset instructions sent')}
          subTitle={tr(
            `Nếu tài khoản ${submittedEmail} tồn tại, liên kết đặt lại mật khẩu đã được gửi vào hộp thư của bạn.`,
            `If an account exists for ${submittedEmail}, a password reset link has been sent to your inbox.`,
          )}
          extra={
            <Link href="/login">
              <Button type="primary" block>
                {tr('Quay lại đăng nhập', 'Back to Sign in')}
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="auth-card__head">
            <h2 className="auth-card__title">{tr('Quên mật khẩu?', 'Forgot password?')}</h2>
            <p className="auth-card__subtitle">
              {tr(
                'Nhập email đăng ký để nhận đường dẫn đặt lại mật khẩu an toàn',
                'Enter your registered email to receive a secure password reset link',
              )}
            </p>
          </div>

          <Form layout="vertical" onFinish={onFinish} requiredMark={false} size="large">
            <Form.Item
              name="email"
              label={tr('Địa chỉ Email', 'Email address')}
              rules={[
                { required: true, message: tr('Vui lòng nhập email', 'Please enter your email') },
                { type: 'email', message: tr('Email không hợp lệ', 'Invalid email address') },
              ]}
            >
              <Input prefix={<MailOutlined style={{ color: '#94a3b8' }} />} placeholder="name@example.com" />
            </Form.Item>

            <Button type="primary" htmlType="submit" loading={loading} block size="large">
              {tr('Gửi liên kết đặt lại', 'Send reset link')}
            </Button>
          </Form>

          <p className="auth-card__footer" style={{ marginTop: 18 }}>
            <Link href="/login">&larr; {tr('Quay lại đăng nhập', 'Back to Sign in')}</Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
