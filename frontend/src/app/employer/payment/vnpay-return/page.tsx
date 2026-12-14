'use client';

import { Suspense, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button, Card, Divider, Space, Spin, Tag, message } from 'antd';
import {
  CheckCircleFilled,
  CloseCircleFilled,
  CopyOutlined,
  CrownOutlined,
  PrinterOutlined,
  SafetyCertificateOutlined,
  SlidersOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@/lib/error';
import { isCandidateSuggestionPackage, isProCustomWeightsPackage } from '@/lib/package-tier';
import { useLanguage } from '@/providers/LanguageProvider';
import { employerService } from '@/services/employer.service';
import type { PremiumPackage } from '@/types';

const VNPAY_ERROR_MAP: Record<string, { vi: string; en: string }> = {
  '07': {
    vi: 'Trừ tiền thành công nhưng giao dịch bị nghi ngờ (liên quan tới lừa đảo/bất thường).',
    en: 'Transaction flagged as suspicious by the bank.',
  },
  '09': {
    vi: 'Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking tại ngân hàng.',
    en: 'Card/account is not registered for Internet Banking.',
  },
  '10': {
    vi: 'Xác thực thông tin thẻ/tài khoản không đúng quá 3 lần.',
    en: 'Card/account authentication failed more than 3 times.',
  },
  '11': {
    vi: 'Đã hết hạn chờ thanh toán. Vui lòng tạo giao dịch mới.',
    en: 'Payment session expired. Please initiate a new checkout.',
  },
  '12': {
    vi: 'Thẻ/Tài khoản của khách hàng đang bị khóa.',
    en: 'Card/account is currently locked.',
  },
  '13': {
    vi: 'Nhập sai mật khẩu xác thực giao dịch (OTP).',
    en: 'Incorrect OTP verification code.',
  },
  '24': {
    vi: 'Bạn đã hủy giao dịch thanh toán trên cổng VNPay.',
    en: 'You cancelled the transaction on VNPay.',
  },
  '51': {
    vi: 'Tài khoản không đủ số dư để thực hiện giao dịch.',
    en: 'Insufficient account balance.',
  },
  '65': {
    vi: 'Tài khoản đã vượt quá hạn mức giao dịch trong ngày.',
    en: 'Daily transaction limit exceeded.',
  },
  '75': {
    vi: 'Ngân hàng thanh toán đang bảo trì.',
    en: 'The issuing bank is under maintenance.',
  },
  '79': {
    vi: 'Nhập sai mật khẩu thanh toán quá số lần quy định.',
    en: 'Too many incorrect password attempts.',
  },
};

function formatVnpPayDate(raw?: string): string {
  if (!raw || raw.length !== 14) return new Date().toLocaleString('vi-VN');
  const y = raw.slice(0, 4);
  const m = raw.slice(4, 6);
  const d = raw.slice(6, 8);
  const hh = raw.slice(8, 10);
  const mm = raw.slice(10, 12);
  const ss = raw.slice(12, 14);
  return `${d}/${m}/${y} ${hh}:${mm}:${ss}`;
}

function VnpayReturnResult() {
  const { lang, tr } = useLanguage();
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

  const copyRef = async (refCode: string) => {
    try {
      await navigator.clipboard.writeText(refCode);
      message.success(tr('Đã sao chép mã giao dịch', 'Transaction reference copied'));
    } catch {
      message.info(refCode);
    }
  };

  if (isLoading) {
    return (
      <Card className="pay-receipt-card" styles={{ body: { padding: 48, textAlign: 'center' } }}>
        <Spin size="large" />
        <h2 style={{ marginTop: 18, marginBottom: 6, fontSize: 18, color: '#0f172a' }}>
          {tr('Đang xác thực giao dịch VNPay...', 'Verifying VNPay transaction...')}
        </h2>
        <p style={{ color: '#64748b', margin: 0 }}>
          {tr(
            'Hệ thống đang đối chiếu chữ ký số HMAC-SHA512 và kích hoạt gói dịch vụ của bạn.',
            'Validating HMAC-SHA512 signature and activating your employer subscription.',
          )}
        </p>
      </Card>
    );
  }

  const paidAmount = paramsObj.vnp_Amount
    ? Math.round(Number(paramsObj.vnp_Amount) / 100)
    : (data?.order as { amount?: number } | undefined)?.amount || 0;
  const txnRef = paramsObj.vnp_TxnRef || data?.order?.paymentRef || '—';
  const bankCode = paramsObj.vnp_BankCode || 'VNPAY';
  const cardType = paramsObj.vnp_CardType || '';
  const transactionNo = paramsObj.vnp_TransactionNo || '—';
  const payDateFormatted = formatVnpPayDate(paramsObj.vnp_PayDate);
  const responseCode = paramsObj.vnp_ResponseCode || '';

  const isSuccess = Boolean(!error && data?.success);

  if (!isSuccess) {
    const mappedReason = responseCode && VNPAY_ERROR_MAP[responseCode];
    const reasonText = error
      ? getErrorMessage(error, tr('Xác thực giao dịch thất bại', 'Transaction verification failed'))
      : mappedReason
        ? tr(mappedReason.vi, mappedReason.en)
        : data?.message || tr('Giao dịch chưa hoàn tất hoặc đã bị hủy.', 'Transaction was not completed.');

    return (
      <Card className="pay-receipt-card" styles={{ body: { padding: 0 } }}>
        <div className="pay-receipt__banner is-error">
          <CloseCircleFilled className="pay-receipt__banner-icon" />
          <h1>{tr('Thanh toán chưa thành công', 'Payment Unsuccessful')}</h1>
          <p>{reasonText}</p>
          {responseCode && (
            <Tag color="error" style={{ marginTop: 8 }}>
              {tr(`Mã phản hồi VNPay: ${responseCode}`, `VNPay Response Code: ${responseCode}`)}
            </Tag>
          )}
        </div>

        <div className="pay-receipt__body">
          <div className="pay-receipt__rows">
            <div className="pay-receipt__row">
              <span>{tr('Mã đơn hàng JobNet', 'Order Reference')}</span>
              <strong style={{ fontFamily: 'monospace' }}>{txnRef}</strong>
            </div>
            {paidAmount > 0 && (
              <div className="pay-receipt__row">
                <span>{tr('Số tiền giao dịch', 'Amount')}</span>
                <strong>{paidAmount.toLocaleString('vi-VN')} VND</strong>
              </div>
            )}
            <div className="pay-receipt__row">
              <span>{tr('Ngân hàng / Cổng', 'Bank / Gateway')}</span>
              <strong>{cardType ? `${bankCode} · ${cardType}` : bankCode}</strong>
            </div>
            <div className="pay-receipt__row">
              <span>{tr('Thời gian', 'Timestamp')}</span>
              <span>{payDateFormatted}</span>
            </div>
          </div>

          <div className="pay-receipt__actions no-print">
            <Link href="/employer/upgrade">
              <Button type="primary" size="large">
                {tr('Thử thanh toán lại', 'Try again')}
              </Button>
            </Link>
            <Link href="/employer/dashboard">
              <Button size="large">{tr('Về bảng điều khiển', 'Back to dashboard')}</Button>
            </Link>
          </div>
        </div>
      </Card>
    );
  }

  const pkg =
    data?.order?.package && typeof data.order.package === 'object'
      ? (data.order.package as PremiumPackage)
      : null;
  const hasSuggestions = pkg ? isCandidateSuggestionPackage(pkg) : true;
  const hasProWeights = pkg ? isProCustomWeightsPackage(pkg) : false;
  const locale = lang === 'EN' ? 'en-US' : 'vi-VN';

  return (
    <Card className="pay-receipt-card" styles={{ body: { padding: 0 } }}>
      {/* Banner thành công */}
      <div className="pay-receipt__banner is-success">
        <CheckCircleFilled className="pay-receipt__banner-icon" />
        <h1>{tr('Thanh toán & Kích hoạt gói thành công!', 'Payment & Activation Successful!')}</h1>
        <p>
          {pkg
            ? tr(
                `${/^gói\s/i.test(pkg.name) ? pkg.name : `Gói ${pkg.name}`} đã được kích hoạt tự động (+${pkg.postLimit} lượt đăng tin, hiệu lực ${pkg.durationDays} ngày).`,
                `${pkg.name} is now active (+${pkg.postLimit} job posts, valid for ${pkg.durationDays} days).`,
              )
            : data?.message}
        </p>
        <div className="pay-receipt__amount-pill">
          {paidAmount.toLocaleString('vi-VN')} VND
        </div>
      </div>

      {/* Chi tiết biên lai điện tử */}
      <div className="pay-receipt__body">
        <div className="pay-receipt__section-title">
          <Space size={8}>
            <SafetyCertificateOutlined style={{ color: '#059669' }} />
            <span>{tr('Biên lai giao dịch điện tử', 'Electronic Payment Receipt')}</span>
          </Space>
          <Tag color="success" style={{ margin: 0 }}>
            {tr('Đã xác thực HMAC-SHA512', 'HMAC-SHA512 Verified')}
          </Tag>
        </div>

        <div className="pay-receipt__rows">
          <div className="pay-receipt__row">
            <span>{tr('Mã đơn hàng JobNet', 'JobNet Order Ref')}</span>
            <Space size={6}>
              <strong style={{ fontFamily: 'monospace', color: '#0f172a' }}>{txnRef}</strong>
              <Button
                type="text"
                size="small"
                icon={<CopyOutlined />}
                className="no-print"
                onClick={() => copyRef(txnRef)}
                aria-label={tr('Sao chép mã đơn hàng', 'Copy order ref')}
              />
            </Space>
          </div>
          <div className="pay-receipt__row">
            <span>{tr('Mã giao dịch VNPay', 'VNPay Transaction No')}</span>
            <strong style={{ fontFamily: 'monospace' }}>{transactionNo}</strong>
          </div>
          <div className="pay-receipt__row">
            <span>{tr('Ngân hàng / Hình thức', 'Bank / Method')}</span>
            <strong>{cardType ? `${bankCode} (${cardType})` : bankCode}</strong>
          </div>
          <div className="pay-receipt__row">
            <span>{tr('Thời gian thanh toán', 'Payment Time')}</span>
            <span>{payDateFormatted}</span>
          </div>
          {paramsObj.vnp_OrderInfo && (
            <div className="pay-receipt__row">
              <span>{tr('Nội dung thanh toán', 'Order Description')}</span>
              <span>{paramsObj.vnp_OrderInfo}</span>
            </div>
          )}
        </div>

        {pkg && (
          <>
            <Divider style={{ margin: '18px 0' }} />
            <div className="pay-receipt__pkg-box">
              <div className="pay-receipt__pkg-head">
                <Space size={8} wrap>
                  <CrownOutlined style={{ color: '#2563eb' }} />
                  <strong>{pkg.name}</strong>
                  {hasProWeights ? (
                    <Tag color="purple" icon={<SlidersOutlined />} style={{ margin: 0 }}>
                      Pro · Custom 9 tiêu chí
                    </Tag>
                  ) : hasSuggestions ? (
                    <Tag color="blue" icon={<ThunderboltOutlined />} style={{ margin: 0 }}>
                      {tr('Gợi ý ứng viên 105đ', '105pt Matching')}
                    </Tag>
                  ) : null}
                </Space>
                <Tag color="success" style={{ margin: 0 }}>
                  +{pkg.postLimit} {tr('lượt đăng tin', 'job posts')}
                </Tag>
              </div>
              {data?.order?.startAt && data?.order?.endAt && (
                <div className="pay-receipt__pkg-dates">
                  {tr('Thời hạn hiệu lực:', 'Valid period:')}{' '}
                  <strong>
                    {new Date(data.order.startAt).toLocaleDateString(locale)} &rarr;{' '}
                    {new Date(data.order.endAt).toLocaleDateString(locale)}
                  </strong>
                </div>
              )}
            </div>
          </>
        )}

        <div className="pay-receipt__actions no-print">
          {hasSuggestions ? (
            <Link href="/employer/suggestions">
              <Button type="primary" size="large">
                {tr('Xem gợi ý ứng viên 105đ', 'View 105pt matched candidates')}
              </Button>
            </Link>
          ) : (
            <Link href="/employer/jobs/new">
              <Button type="primary" size="large">
                {tr('Đăng tin tuyển dụng ngay', 'Post a job now')}
              </Button>
            </Link>
          )}

          {hasSuggestions && (
            <Link href="/employer/jobs/new">
              <Button size="large">{tr('Đăng tin mới', 'Post a job')}</Button>
            </Link>
          )}

          <Link href="/employer/upgrade">
            <Button size="large">{tr('Lịch sử giao dịch', 'Billing history')}</Button>
          </Link>

          <Button
            size="large"
            icon={<PrinterOutlined />}
            onClick={() => window.print()}
          >
            {tr('In biên lai', 'Print receipt')}
          </Button>
        </div>
      </div>
    </Card>
  );
}

export default function VnpayReturnPage() {
  const { tr } = useLanguage();
  return (
    <div className="pay-receipt-wrap">
      <Suspense
        fallback={
          <Card className="pay-receipt-card" styles={{ body: { padding: 48, textAlign: 'center' } }}>
            <Spin size="large" />
            <p style={{ marginTop: 12 }}>
              {tr('Đang xử lý kết quả thanh toán...', 'Processing payment result...')}
            </p>
          </Card>
        }
      >
        <VnpayReturnResult />
      </Suspense>
    </div>
  );
}
