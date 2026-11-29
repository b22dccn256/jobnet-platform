'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button, Card, Result, Spin } from 'antd';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@/lib/error';
import { isCandidateSuggestionPackage, isProCustomWeightsPackage } from '@/lib/package-tier';
import { employerService } from '@/services/employer.service';
import type { PremiumPackage } from '@/types';

function VnpayReturnResult() {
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
        <p style={{ marginTop: 12 }}>Đang xác thực chữ ký và số tiền giao dịch VNPay...</p>
      </div>
    );
  }

  if (error || !data?.success) {
    return (
      <Result
        status="error"
        title="Thanh toán không thành công"
        subTitle={
          error ? getErrorMessage(error, 'Xác thực giao dịch thất bại') : data?.message
        }
        extra={
          <Link href="/employer/upgrade">
            <Button type="primary">Quay lại chọn gói</Button>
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
    ? `Đã kích hoạt ${pkg.name} (+${pkg.postLimit} lượt đăng tin, hiệu lực ${pkg.durationDays} ngày${
        hasProWeights ? ', mở khóa tùy chỉnh đầu điểm 9 tiêu chí' : ''
      }).`
    : data.message;

  return (
    <Result
      status="success"
      title="Kích hoạt gói dịch vụ thành công!"
      subTitle={detailLine}
      extra={
        hasSuggestions
          ? [
              <Link href="/employer/suggestions" key="suggest">
                <Button type="primary">Xem gợi ý ứng viên ngay</Button>
              </Link>,
              <Link href="/employer/jobs/new" key="new-job">
                <Button>Đăng tin mới</Button>
              </Link>,
              <Link href="/employer/dashboard" key="dash">
                <Button>Về bảng điều khiển</Button>
              </Link>,
            ]
          : [
              <Link href="/employer/jobs/new" key="new-job">
                <Button type="primary">Đăng tin tuyển dụng ngay</Button>
              </Link>,
              <Link href="/employer/dashboard" key="dash">
                <Button>Về bảng điều khiển</Button>
              </Link>,
            ]
      }
    />
  );
}

export default function VnpayReturnPage() {
  return (
    <div className="container section">
      <Card style={{ borderRadius: 16, maxWidth: 640, margin: '0 auto' }}>
        <Suspense fallback={<div>Đang xử lý kết quả thanh toán...</div>}>
          <VnpayReturnResult />
        </Suspense>
      </Card>
    </div>
  );
}
