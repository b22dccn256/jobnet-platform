'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button, Card, Result, Spin } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@/lib/error';
import { isCandidateSuggestionPackage, isProCustomWeightsPackage } from '@/lib/package-tier';
import { useLanguage } from '@/providers/LanguageProvider';
import { employerService } from '@/services/employer.service';
import type { PremiumPackage } from '@/types';

function VnpayReturnResult() {
  const { tr } = useLanguage();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const paramsObj: Record<string, string> = {};
  searchParams.forEach((value, key) => {
    paramsObj[key] = value;
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ['vnpayReturn', paramsObj.vnp_TxnRef],
    queryFn: () => employerService.verifyVnpayReturn(paramsObj),
    enabled: Boolean(paramsObj.vnp_TxnRef),
    retry: false,
  });

  useEffect(() => {
    if (data?.success) {
      queryClient.invalidateQueries({ queryKey: ['activePremium'] });
      queryClient.invalidateQueries({ queryKey: ['myPremiumOrders'] });
      queryClient.invalidateQueries({ queryKey: ['recommendedCandidates'] });
      queryClient.invalidateQueries({ queryKey: ['premiumPackages'] });
      queryClient.invalidateQueries({ queryKey: ['employerJobsSummary'] });
    }
  }, [data?.success, queryClient]);

  if (isLoading) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <Spin size="large" />
        <p style={{ marginTop: 12 }}>
          {tr('Đang xác thực chữ ký và số tiền giao dịch VNPay...', 'Verifying VNPay signature and transaction amount...')}
        </p>
      </div>
    );
  }

  if (error || !data?.success) {
    return (
      <Result
        status="error"
        title={tr('Thanh toán không thành công', 'Payment unsuccessful')}
        subTitle={
          error ? getErrorMessage(error, tr('Xác thực giao dịch thất bại', 'Transaction verification failed')) : data?.message
        }
        extra={
          <Link href="/employer/upgrade">
            <Button type="primary">{tr('Quay lại chọn gói', 'Back to plans')}</Button>
          </Link>
        }
      />
    );
  }

  const pkg =
    data.order?.package && typeof data.order.package === 'object'
      ? (data.order.package as PremiumPackage)
      : null;
  const hasSuggestions = pkg ? isCandidateSuggestionPackage(pkg) : true;
  const hasProWeights = pkg ? isProCustomWeightsPackage(pkg) : false;

  const detailLine = pkg
    ? tr(
        `Đã kích hoạt ${pkg.name} (+${pkg.postLimit} lượt đăng tin, hiệu lực ${pkg.durationDays} ngày${
          hasProWeights ? ', mở khóa tùy chỉnh đầu điểm 9 tiêu chí' : ''
        }).`,
        `Activated ${pkg.name} (+${pkg.postLimit} job posts, valid ${pkg.durationDays} days${
          hasProWeights ? ', unlocked custom 9-criteria weights' : ''
        }).`,
      )
    : data.message;

  return (
    <Result
      status="success"
      title={tr('Kích hoạt gói dịch vụ thành công!', 'Subscription activated successfully!')}
      subTitle={detailLine}
      extra={
        hasSuggestions
          ? [
              <Link href="/employer/suggestions" key="suggest">
                <Button type="primary">{tr('Xem gợi ý ứng viên ngay', 'View matched candidates')}</Button>
              </Link>,
              <Link href="/employer/jobs/new" key="new-job">
                <Button>{tr('Đăng tin mới', 'Post a job')}</Button>
              </Link>,
              <Link href="/employer/dashboard" key="dash">
                <Button>{tr('Về bảng điều khiển', 'Go to dashboard')}</Button>
              </Link>,
            ]
          : [
              <Link href="/employer/jobs/new" key="new-job">
                <Button type="primary">{tr('Đăng tin tuyển dụng ngay', 'Post a job now')}</Button>
              </Link>,
              <Link href="/employer/dashboard" key="dash">
                <Button>{tr('Về bảng điều khiển', 'Go to dashboard')}</Button>
              </Link>,
            ]
      }
    />
  );
}

export default function VnpayReturnPage() {
  const { tr } = useLanguage();
  return (
    <div className="container section">
      <Card style={{ borderRadius: 16, maxWidth: 640, margin: '0 auto' }}>
        <Suspense fallback={<div>{tr('Đang xử lý kết quả thanh toán...', 'Processing payment result...')}</div>}>
          <VnpayReturnResult />
        </Suspense>
      </Card>
    </div>
  );
}
