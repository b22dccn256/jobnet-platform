'use client';

import { Suspense, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Alert, Button, Card, Divider, Skeleton, Space, Tag, Tooltip, message } from 'antd';
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  BankOutlined,
  CheckCircleFilled,
  CopyOutlined,
  CreditCardOutlined,
  CrownOutlined,
  LockOutlined,
  QrcodeOutlined,
  SafetyCertificateOutlined,
  SlidersOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { getErrorMessage } from '@/lib/error';
import { isCandidateSuggestionPackage, isProCustomWeightsPackage } from '@/lib/package-tier';
import { useLanguage } from '@/providers/LanguageProvider';
import { employerService } from '@/services/employer.service';
import type { RootState } from '@/store';
import type { PremiumPackage } from '@/types';

type PaymentChannel = 'VNBANK' | 'VNPAYQR' | 'INTCARD';

interface DomesticBankOption {
  code: string;
  name: string;
  shortName: string;
  sandboxRecommended?: boolean;
}

const DOMESTIC_BANKS: DomesticBankOption[] = [
  { code: 'NCB', name: 'Ngân hàng Quốc Dân (NCB)', shortName: 'NCB', sandboxRecommended: true },
  { code: 'VNBANK', name: 'Chọn ngân hàng trên VNPay', shortName: 'Tất cả ATM' },
  { code: 'VCB', name: 'Vietcombank', shortName: 'Vietcombank' },
  { code: 'BIDV', name: 'BIDV', shortName: 'BIDV' },
  { code: 'TECHCOMBANK', name: 'Techcombank', shortName: 'Techcombank' },
  { code: 'VIETINBANK', name: 'VietinBank', shortName: 'VietinBank' },
  { code: 'MBBANK', name: 'MB Bank', shortName: 'MB Bank' },
  { code: 'ACB', name: 'ACB', shortName: 'ACB' },
];

const SANDBOX_TEST_FIELDS = [
  { key: 'bank', labelVi: 'Ngân hàng', labelEn: 'Bank', value: 'NCB' },
  { key: 'card', labelVi: 'Số thẻ', labelEn: 'Card number', value: '9704198526191432198' },
  { key: 'holder', labelVi: 'Tên chủ thẻ', labelEn: 'Cardholder', value: 'NGUYEN VAN A' },
  { key: 'issue', labelVi: 'Ngày phát hành', labelEn: 'Issue date', value: '07/15' },
  { key: 'otp', labelVi: 'Mã OTP', labelEn: 'OTP code', value: '123456' },
];

function CheckoutContent() {
  const { lang, tr } = useLanguage();
  const router = useRouter();
  const searchParams = useSearchParams();
  const authUser = useSelector((state: RootState) => state.auth.user);

  const packageId = searchParams.get('packageId') || '';

  const [channel, setChannel] = useState<PaymentChannel>('VNBANK');
  const [domesticBank, setDomesticBank] = useState<string>('NCB');

  const { data: packagesData, isLoading: pkgLoading } = useQuery({
    queryKey: ['premiumPackages'],
    queryFn: () => employerService.getPackages(),
  });

  const { data: activeSub } = useQuery({
    queryKey: ['activePremium'],
    queryFn: () => employerService.getActivePremium(),
  });

  const { data: myCompany, isLoading: companyLoading } = useQuery({
    queryKey: ['myCompany'],
    queryFn: () => employerService.getMyCompany(),
    retry: false,
  });

  const selectedPkg: PremiumPackage | undefined = useMemo(() => {
    const items = packagesData?.items || [];
    if (!items.length) return undefined;
    if (packageId) {
      return items.find((p) => p._id === packageId) || items[0];
    }
    return items[0];
  }, [packagesData?.items, packageId]);

  const effectiveBankCode = useMemo(() => {
    if (channel === 'VNPAYQR') return 'VNPAYQR';
    if (channel === 'INTCARD') return 'INTCARD';
    return domesticBank || 'VNBANK';
  }, [channel, domesticBank]);

  const payMutation = useMutation({
    mutationFn: () => {
      if (!selectedPkg) {
        throw new Error(tr('Vui lòng chọn gói dịch vụ', 'Please select a package'));
      }
      return employerService.createVnpayUrl(selectedPkg._id, effectiveBankCode);
    },
    onSuccess: (res) => {
      if (res.mode === 'mock') {
        window.location.href = res.paymentUrl;
        return;
      }
      window.location.href = res.paymentUrl;
    },
    onError: (err) => {
      message.error(
        getErrorMessage(
          err,
          tr('Không thể khởi tạo giao dịch VNPay', 'Could not initialize VNPay transaction'),
        ),
      );
    },
  });

  const copyText = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      message.success(tr(`Đã sao chép ${label}: ${value}`, `Copied ${label}: ${value}`));
    } catch {
      message.info(value);
    }
  };

  if (pkgLoading) {
    return (
      <div className="pay-shell">
        <Card style={{ borderRadius: 16 }}>
          <Skeleton active paragraph={{ rows: 7 }} />
        </Card>
      </div>
    );
  }

  if (!selectedPkg) {
    return (
      <div className="pay-shell">
        <Card style={{ borderRadius: 16 }}>
          <Alert
            type="warning"
            showIcon
            message={tr('Không tìm thấy gói dịch vụ cần thanh toán', 'Selected package not found')}
            description={tr(
              'Vui lòng quay lại trang Nâng cấp để chọn gói dịch vụ phù hợp.',
              'Please return to the Upgrade page to choose a subscription package.',
            )}
            action={
              <Link href="/employer/upgrade">
                <Button type="primary">{tr('Quay lại chọn gói', 'Back to plans')}</Button>
              </Link>
            }
          />
        </Card>
      </div>
    );
  }

  const currentPosts = activeSub?.effectiveRemainingPosts ?? activeSub?.subscription?.remainingPosts ?? 0;
  const projectedPosts = currentPosts + (selectedPkg.postLimit || 0);
  const projectedExpiry = new Date(
    Date.now() + (selectedPkg.durationDays || 30) * 24 * 60 * 60 * 1000,
  ).toLocaleDateString(lang === 'EN' ? 'en-US' : 'vi-VN');

  const hasPro = isProCustomWeightsPackage(selectedPkg);
  const hasSuggestions = isCandidateSuggestionPackage(selectedPkg);
  const features = [...(selectedPkg.features || [])];
  if (hasPro && !features.some((f) => f.toLowerCase().includes('9 tiêu chí'))) {
    features.push(
      tr('Tùy chỉnh đầu điểm 9 tiêu chí gợi ý ứng viên', 'Customize 9-criteria candidate scoring weights'),
    );
  }

  return (
    <div className="pay-shell">
      <div className="pay-topbar">
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => router.push('/employer/upgrade')}
          style={{ paddingInline: 4, fontWeight: 500 }}
        >
          {tr('Quay lại chọn gói dịch vụ', 'Back to plans')}
        </Button>

        <div className="pay-stepper" aria-label={tr('Tiến trình thanh toán', 'Checkout progress')}>
          <span className="pay-stepper__step is-done">
            <CheckCircleFilled /> {tr('1. Chọn gói', '1. Choose plan')}
          </span>
          <span className="pay-stepper__sep" />
          <span className="pay-stepper__step is-active">
            <span className="pay-stepper__num">2</span>{' '}
            {tr('Xác nhận & Phương thức', 'Confirm & Method')}
          </span>
          <span className="pay-stepper__sep" />
          <span className="pay-stepper__step">
            <span className="pay-stepper__num">3</span>{' '}
            {tr('Xác thực VNPay & Kích hoạt', 'VNPay & Activate')}
          </span>
        </div>
      </div>

      <div className="pay-header">
        <div>
          <h1 className="section__title" style={{ marginBottom: 4 }}>
            {tr('Xác nhận đơn hàng & Thanh toán', 'Order Review & Checkout')}
          </h1>
          <p className="section__subtitle">
            {tr(
              'Kiểm tra thông tin gói dịch vụ, chọn phương thức thanh toán ưu tiên trước khi chuyển sang cổng bảo mật VNPay',
              'Review your subscription details and select a payment method before proceeding to VNPay secure gateway',
            )}
          </p>
        </div>
        <Tag color="blue" icon={<SafetyCertificateOutlined />} className="pay-secure-pill">
          {tr('Bảo mật HMAC-SHA512 · VNPay 2.1.0', 'HMAC-SHA512 · VNPay 2.1.0')}
        </Tag>
      </div>

      <div className="pay-grid">
        {/* Cột trái: Doanh nghiệp + Phương thức thanh toán + Thẻ test Sandbox */}
        <div className="pay-main">
          {/* 1. Thông tin doanh nghiệp */}
          <Card className="pay-card" styles={{ body: { padding: 20 } }}>
            <div className="pay-card__head">
              <span className="pay-card__icon">
                <BankOutlined />
              </span>
              <div>
                <h2 className="pay-card__title">
                  {tr('Thông tin doanh nghiệp thanh toán', 'Billing Organization')}
                </h2>
                <p className="pay-card__desc">
                  {tr('Gói dịch vụ và lượt đăng tin sẽ được kích hoạt trực tiếp cho doanh nghiệp này', 'The package and posting quota will be activated immediately for this company')}
                </p>
              </div>
            </div>

            {companyLoading ? (
              <Skeleton active title={false} paragraph={{ rows: 2 }} />
            ) : myCompany ? (
              <div className="pay-org-grid">
                <div>
                  <span className="pay-meta-label">{tr('Tên doanh nghiệp', 'Company name')}</span>
                  <strong className="pay-meta-value">{myCompany.name}</strong>
                </div>
                <div>
                  <span className="pay-meta-label">{tr('Email nhận biên lai', 'Receipt email')}</span>
                  <strong className="pay-meta-value">{authUser?.email || '—'}</strong>
                </div>
                <div>
                  <span className="pay-meta-label">{tr('Lĩnh vực', 'Industry')}</span>
                  <span className="pay-meta-value">{myCompany.industry || tr('Chưa cập nhật', 'Not specified')}</span>
                </div>
                <div>
                  <span className="pay-meta-label">{tr('Địa chỉ', 'Address')}</span>
                  <span className="pay-meta-value">{myCompany.address || tr('Chưa cập nhật', 'Not specified')}</span>
                </div>
              </div>
            ) : (
              <Alert
                type="warning"
                showIcon
                message={tr(
                  'Bạn cần cập nhật hồ sơ công ty tại Bảng điều khiển trước khi thanh toán.',
                  'Please complete your company profile on the Dashboard before paying.',
                )}
              />
            )}
          </Card>

          {/* 2. Chọn phương thức thanh toán */}
          <Card className="pay-card" styles={{ body: { padding: 20 } }}>
            <div className="pay-card__head">
              <span className="pay-card__icon">
                <CreditCardOutlined />
              </span>
              <div>
                <h2 className="pay-card__title">
                  {tr('Chọn phương thức thanh toán VNPay', 'Select VNPay Payment Method')}
                </h2>
                <p className="pay-card__desc">
                  {tr(
                    'Chọn trước ngân hàng để mở thẳng biểu mẫu thanh toán tương ứng trên cổng VNPay',
                    'Pre-select your preferred bank to jump directly to the card/QR form on VNPay',
                  )}
                </p>
              </div>
            </div>

            <div className="pay-methods">
              <button
                type="button"
                className={`pay-method-card${channel === 'VNBANK' ? ' is-selected' : ''}`}
                onClick={() => setChannel('VNBANK')}
              >
                <span className="pay-method-card__radio" />
                <span className="pay-method-card__icon">
                  <BankOutlined />
                </span>
                <div className="pay-method-card__body">
                  <div className="pay-method-card__top">
                    <strong>{tr('Thẻ ATM / Tài khoản ngân hàng nội địa', 'Domestic ATM / Bank Account')}</strong>
                    <Tag color="green" style={{ margin: 0 }}>
                      {tr('Phổ biến', 'Popular')}
                    </Tag>
                  </div>
                  <p>
                    {tr(
                      'Hỗ trợ hơn 40 ngân hàng Việt Nam (NCB, Vietcombank, BIDV, Techcombank...). Xác thực qua OTP.',
                      'Supports 40+ Vietnamese banks (NCB, Vietcombank, BIDV, Techcombank...) with OTP verification.',
                    )}
                  </p>
                </div>
              </button>

              {channel === 'VNBANK' && (
                <div className="pay-bank-picker">
                  <div className="pay-bank-picker__label">
                    {tr('Chọn nhanh ngân hàng (chọn NCB để vào thẳng bước nhập thẻ test Sandbox):', 'Quick bank selection (pick NCB to jump straight to Sandbox card form):')}
                  </div>
                  <div className="pay-bank-pills">
                    {DOMESTIC_BANKS.map((b) => (
                      <button
                        key={b.code}
                        type="button"
                        className={`pay-bank-pill${domesticBank === b.code ? ' is-selected' : ''}`}
                        onClick={() => setDomesticBank(b.code)}
                      >
                        <span>{b.shortName}</span>
                        {b.sandboxRecommended && (
                          <span className="pay-bank-pill__tag">Sandbox</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                className={`pay-method-card${channel === 'VNPAYQR' ? ' is-selected' : ''}`}
                onClick={() => setChannel('VNPAYQR')}
              >
                <span className="pay-method-card__radio" />
                <span className="pay-method-card__icon">
                  <QrcodeOutlined />
                </span>
                <div className="pay-method-card__body">
                  <div className="pay-method-card__top">
                    <strong>{tr('Ứng dụng ngân hàng quét mã VNPAY-QR', 'Mobile Banking / VNPAY-QR')}</strong>
                    <Tag color="blue" style={{ margin: 0 }}>
                      QR
                    </Tag>
                  </div>
                  <p>
                    {tr(
                      'Mở ứng dụng ngân hàng hoặc ví VNPAY để quét mã QR thanh toán nhanh không cần nhập số thẻ.',
                      'Scan QR code using your banking app or VNPAY wallet without typing card details.',
                    )}
                  </p>
                </div>
              </button>

              <button
                type="button"
                className={`pay-method-card${channel === 'INTCARD' ? ' is-selected' : ''}`}
                onClick={() => setChannel('INTCARD')}
              >
                <span className="pay-method-card__radio" />
                <span className="pay-method-card__icon">
                  <CreditCardOutlined />
                </span>
                <div className="pay-method-card__body">
                  <div className="pay-method-card__top">
                    <strong>{tr('Thẻ thanh toán quốc tế (Visa / Mastercard / JCB)', 'International Card (Visa / Mastercard / JCB)')}</strong>
                  </div>
                  <p>
                    {tr(
                      'Thanh toán trực tiếp bằng thẻ tín dụng hoặc thẻ ghi nợ quốc tế phát hành tại Việt Nam và nước ngoài.',
                      'Pay securely with international credit or debit cards.',
                    )}
                  </p>
                </div>
              </button>
            </div>
          </Card>

          {/* 3. Hộp thông tin thẻ test VNPay Sandbox (1 chạm sao chép) */}
          <div className="pay-sandbox-box">
            <div className="pay-sandbox-box__head">
              <Space size={8}>
                <ThunderboltOutlined style={{ color: '#2563eb' }} />
                <strong>
                  {tr('Thông tin thẻ kiểm thử VNPay Sandbox (bấm để sao chép nhanh)', 'VNPay Sandbox Test Card (click to copy)')}
                </strong>
              </Space>
              <Tag color="processing" style={{ margin: 0 }}>
                {tr('Môi trường thử nghiệm', 'Sandbox')}
              </Tag>
            </div>
            <div className="pay-sandbox-grid">
              {SANDBOX_TEST_FIELDS.map((field) => (
                <Tooltip key={field.key} title={tr('Bấm để sao chép', 'Click to copy')}>
                  <button
                    type="button"
                    className="pay-sandbox-item"
                    onClick={() => copyText(tr(field.labelVi, field.labelEn), field.value)}
                  >
                    <span className="pay-sandbox-item__label">{tr(field.labelVi, field.labelEn)}</span>
                    <span className="pay-sandbox-item__val">
                      <code>{field.value}</code>
                      <CopyOutlined />
                    </span>
                  </button>
                </Tooltip>
              ))}
            </div>
          </div>
        </div>

        {/* Cột phải: Tóm tắt đơn hàng (Sticky Order Summary) */}
        <aside className="pay-aside">
          <Card className="pay-summary-card" styles={{ body: { padding: 22 } }}>
            <div className="pay-summary-card__badge-row">
              <Tag color="blue" icon={<CrownOutlined />} style={{ margin: 0 }}>
                {tr('Tóm tắt đơn hàng', 'Order Summary')}
              </Tag>
              {hasPro ? (
                <Tag color="purple" icon={<SlidersOutlined />} style={{ margin: 0 }}>
                  Pro · 9 tiêu chí
                </Tag>
              ) : hasSuggestions ? (
                <Tag color="cyan" icon={<ThunderboltOutlined />} style={{ margin: 0 }}>
                  {tr('Gợi ý 105đ', '105pt Match')}
                </Tag>
              ) : null}
            </div>

            <h2 className="pay-summary-card__pkg">{selectedPkg.name}</h2>
            <p className="pay-summary-card__sub">
              {tr(
                `Hiệu lực ${selectedPkg.durationDays} ngày · Cộng thêm ${selectedPkg.postLimit} lượt đăng tin`,
                `Valid ${selectedPkg.durationDays} days · Adds ${selectedPkg.postLimit} job posts`,
              )}
            </p>

            {/* Dự kiến thay đổi hạn mức */}
            <div className="pay-quota-preview">
              <div className="pay-quota-preview__row">
                <span>{tr('Lượt đăng tin sau khi mua', 'Posting quota after checkout')}</span>
                <strong>
                  {currentPosts} &rarr;{' '}
                  <span style={{ color: '#059669' }}>{projectedPosts} {tr('lượt', 'posts')}</span>
                </strong>
              </div>
              <div className="pay-quota-preview__row">
                <span>{tr('Thời hạn gói mới dự kiến', 'Estimated new expiry')}</span>
                <strong>{projectedExpiry}</strong>
              </div>
              <div className="pay-quota-preview__row">
                <span>{tr('Kênh thanh toán đã chọn', 'Selected channel')}</span>
                <strong>{effectiveBankCode}</strong>
              </div>
            </div>

            <ul className="pay-summary-features">
              {features.map((f) => (
                <li key={f}>
                  <CheckCircleFilled style={{ color: '#10b981', marginTop: 3 }} />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <Divider style={{ margin: '14px 0' }} />

            <div className="pay-totals">
              <div className="pay-totals__row">
                <span>{tr('Giá gói dịch vụ', 'Plan price')}</span>
                <span>{selectedPkg.price.toLocaleString('vi-VN')} VND</span>
              </div>
              <div className="pay-totals__row">
                <span>{tr('Phí giao dịch cổng VNPay', 'Gateway fee')}</span>
                <span style={{ color: '#059669' }}>{tr('Miễn phí', 'Free')}</span>
              </div>
              <div className="pay-totals__row is-grand">
                <span>{tr('Tổng thanh toán', 'Total due')}</span>
                <strong>{selectedPkg.price.toLocaleString('vi-VN')} VND</strong>
              </div>
            </div>

            <Button
              type="primary"
              size="large"
              block
              icon={<LockOutlined />}
              loading={payMutation.isPending}
              disabled={!myCompany}
              onClick={() => payMutation.mutate()}
              style={{ height: 48, fontSize: 15, fontWeight: 600, marginTop: 14, borderRadius: 10 }}
            >
              {tr('Thanh toán', 'Pay')} {selectedPkg.price.toLocaleString('vi-VN')} VND{' '}
              <ArrowRightOutlined />
            </Button>

            <p className="pay-summary-note">
              <SafetyCertificateOutlined />{' '}
              {tr(
                'Hệ thống tự động kích hoạt gói và cộng lượt đăng tin ngay khi VNPay xác nhận thành công.',
                'Your plan and posting quota activate automatically as soon as VNPay confirms the payment.',
              )}
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}

export default function PaymentCheckoutPage() {
  const { tr } = useLanguage();
  return (
    <Suspense
      fallback={
        <div className="pay-shell">
          <Card style={{ borderRadius: 16 }}>
            <Skeleton active paragraph={{ rows: 6 }} />
            <p style={{ marginTop: 8, color: '#64748b' }}>
              {tr('Đang tải trang thanh toán...', 'Loading checkout page...')}
            </p>
          </Card>
        </div>
      }
    >
      <CheckoutContent />
    </Suspense>
  );
}
