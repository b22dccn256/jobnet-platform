'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button, Card, Result, Spin } from 'antd';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { authService } from '@/services/auth.service';

function VerifyEmailInner() {
  const { tr } = useLanguage();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [detail, setDetail] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setDetail(tr('Thiếu mã xác thực email.', 'Missing verification token.'));
      return;
    }
    authService
      .verifyEmail(token)
      .then((res) => {
        setStatus('success');
        setDetail(res.data?.message || tr('Xác thực email thành công!', 'Email verified successfully!'));
      })
      .catch((err) => {
        setStatus('error');
        setDetail(
          getErrorMessage(
            err,
            tr('Liên kết xác thực không hợp lệ hoặc đã hết hạn.', 'Invalid or expired verification link.'),
          ),
        );
      });
  }, [token, tr]);

  if (status === 'loading') {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Spin size="large" />
        <p style={{ marginTop: 12 }}>{tr('Đang xác thực địa chỉ email...', 'Verifying your email...')}</p>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <Result
        status="error"
        title={tr('Xác thực email thất bại', 'Email verification failed')}
        subTitle={detail}
        extra={
          <Link href="/cv">
            <Button type="primary">{tr('Quay lại hồ sơ CV', 'Back to CV profile')}</Button>
          </Link>
        }
      />
    );
  }

  return (
    <Result
      status="success"
      title={tr('Xác thực email thành công!', 'Email verified!')}
      subTitle={detail}
      extra={[
        <Link href="/cv" key="cv">
          <Button type="primary">{tr('Xem hồ sơ CV của tôi', 'Go to my CV')}</Button>
        </Link>,
        <Link href="/" key="home">
          <Button>{tr('Trang chủ', 'Home')}</Button>
        </Link>,
      ]}
    />
  );
}

export default function VerifyEmailPage() {
  const { tr } = useLanguage();
  return (
    <div className="container section">
      <Card style={{ borderRadius: 16, maxWidth: 560, margin: '0 auto' }}>
        <Suspense fallback={<div>{tr('Đang tải...', 'Loading...')}</div>}>
          <VerifyEmailInner />
        </Suspense>
      </Card>
    </div>
  );
}
