'use client';

import { useRouter } from 'next/navigation';
import { Button, Card, Space, Table, Tag } from 'antd';
import {
  CheckCircleFilled,
  CrownOutlined,
  SafetyCertificateOutlined,
  SlidersOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { isCandidateSuggestionPackage, isProCustomWeightsPackage } from '@/lib/package-tier';
import { useLanguage } from '@/providers/LanguageProvider';
import { employerService } from '@/services/employer.service';
import type { PremiumPackage, RecruiterPremium } from '@/types';

export default function EmployerUpgradePage() {
  const { lang, tr } = useLanguage();
  const router = useRouter();
  const { data: packages } = useQuery({
    queryKey: ['premiumPackages'],
    queryFn: () => employerService.getPackages(),
  });

  const { data: activeSub } = useQuery({
    queryKey: ['activePremium'],
    queryFn: () => employerService.getActivePremium(),
  });

  const { data: myOrders, isLoading: ordersLoading } = useQuery({
    queryKey: ['myPremiumOrders'],
    queryFn: () => employerService.getMyPremiumOrders(),
  });

  const handleSelectPackage = (pkg: PremiumPackage) => {
    router.push(`/employer/payment/checkout?packageId=${encodeURIComponent(pkg._id)}`);
  };

  const list = packages?.items || [];
  const activePkgObj =
    activeSub?.subscription?.package && typeof activeSub.subscription.package === 'object'
      ? (activeSub.subscription.package as PremiumPackage)
      : null;
  const activePkgId = activePkgObj?._id || (activeSub?.subscription?.package as string | undefined);
  const displayEndAt = activeSub?.latestEndAt || activeSub?.subscription?.endAt;

  return (
    <>
      <div className="section__head">
        <div>
          <h1 className="section__title">{tr('Nâng cấp gói dịch vụ Nhà tuyển dụng', 'Upgrade Employer Plan')}</h1>
          <p className="section__subtitle">
            {tr(
              'Mở rộng hạn mức đăng tin, gợi ý ứng viên 105 điểm và tùy chỉnh trọng số 9 tiêu chí qua VNPay',
              'Expand job posting quota, 105-point candidate matching, and custom 9-criteria weights via VNPay',
            )}
          </p>
        </div>
        {activeSub?.active && (
          <Tag color="success" icon={<CrownOutlined />} style={{ padding: '6px 14px', fontSize: 13 }}>
            {tr('Đang dùng:', 'Current plan:')}{' '}
            <strong>{activePkgObj?.name || tr('Gói Premium', 'Premium Plan')}</strong> ·{' '}
            {tr('Còn', '')}{' '}
            <strong>{activeSub.effectiveRemainingPosts ?? activeSub.subscription?.remainingPosts ?? 0}</strong>{' '}
            {tr('lượt đăng', 'posts left')}
            {displayEndAt
              ? ` · ${tr('HSD', 'Exp')} ${new Date(displayEndAt).toLocaleDateString(lang === 'EN' ? 'en-US' : 'vi-VN')}`
              : ''}
          </Tag>
        )}
      </div>

      <div className="pricing-grid">
        {list.map((pkg, idx) => {
          const isFeatured = idx === 1 || (list.length === 1 && idx === 0);
          const isCurrentPlan = Boolean(activeSub?.active && activePkgId && activePkgId === pkg._id);
          const hasCustomWeights = isProCustomWeightsPackage(pkg);
          const hasSuggestions = isCandidateSuggestionPackage(pkg);
          const features = [...(pkg.features || [])];
          if (
            hasCustomWeights &&
            !features.some((f) => f.toLowerCase().includes('9 tiêu chí'))
          ) {
            features.push(
              tr('Tùy chỉnh đầu điểm 9 tiêu chí gợi ý ứng viên', 'Customize 9-criteria candidate scoring weights'),
            );
          }

          let ctaLabel = tr('Thanh toán qua VNPay', 'Pay via VNPay');
          if (isCurrentPlan) {
            ctaLabel = tr('Mua thêm lượt / Gia hạn', 'Buy more / Renew');
          } else if (activeSub?.active && activePkgObj && pkg.price > activePkgObj.price) {
            ctaLabel = tr('Nâng cấp qua VNPay', 'Upgrade via VNPay');
          }

          return (
            <article
              key={pkg._id}
              className={`pricing-card${isFeatured ? ' is-featured' : ''}`}
            >
              {isFeatured && (
                <span className="pricing-card__ribbon">{tr('Được chọn nhiều nhất', 'Most popular')}</span>
              )}

              <div className="pricing-card__head">
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 8,
                    flexWrap: 'wrap',
                  }}
                >
                  <h2 className="pricing-card__name" style={{ marginBottom: 0 }}>
                    {pkg.name}
                  </h2>
                  <Space size={4} wrap>
                    {isCurrentPlan && (
                      <Tag color="success" style={{ margin: 0 }}>
                        {tr('Đang sử dụng', 'Active')}
                      </Tag>
                    )}
                    {hasCustomWeights ? (
                      <Tag color="purple" icon={<SlidersOutlined />} style={{ margin: 0 }}>
                        {tr('Custom 9 tiêu chí', 'Custom 9 criteria')}
                      </Tag>
                    ) : hasSuggestions ? (
                      <Tag color="blue" icon={<ThunderboltOutlined />} style={{ margin: 0 }}>
                        {tr('Gợi ý 105đ', '105pt Matching')}
                      </Tag>
                    ) : null}
                  </Space>
                </div>
                <div className="pricing-card__price" style={{ marginTop: 8 }}>
                  <strong>{pkg.price.toLocaleString('vi-VN')}</strong>
                  <span>VND</span>
                </div>
                <p className="pricing-card__meta">
                  {tr(
                    `Hiệu lực ${pkg.durationDays} ngày · Tối đa ${pkg.postLimit} tin đăng`,
                    `Valid ${pkg.durationDays} days · Up to ${pkg.postLimit} job posts`,
                  )}
                </p>
              </div>

              <ul className="pricing-card__features">
                {features.map((f) => (
                  <li key={f}>
                    <CheckCircleFilled className="pricing-card__check" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>

              <div className="pricing-card__foot">
                <Button
                  type={isFeatured ? 'primary' : 'default'}
                  block
                  size="large"
                  onClick={() => handleSelectPackage(pkg)}
                >
                  {ctaLabel}
                </Button>
                <p className="pricing-card__secure">
                  <SafetyCertificateOutlined />{' '}
                  {tr('Xác thực chữ ký số HMAC-SHA512', 'HMAC-SHA512 digital signature verified')}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {myOrders && myOrders.items.length > 0 && (
        <Card
          title={tr('Lịch sử giao dịch & Hạn mức từng gói dịch vụ', 'Transaction history & Plan quotas')}
          style={{ borderRadius: 14, marginTop: 28 }}
        >
          <Table<RecruiterPremium>
            rowKey="_id"
            loading={ordersLoading}
            dataSource={myOrders.items}
            pagination={false}
            scroll={{ x: 680 }}
            columns={[
              {
                title: tr('Gói dịch vụ', 'Package'),
                render: (_, r) => {
                  const p = typeof r.package === 'object' ? (r.package as PremiumPackage) : null;
                  return (
                    <Space size={6} wrap>
                      <strong style={{ color: '#0f172a' }}>{p?.name || tr('Gói dịch vụ', 'Service plan')}</strong>
                      {p && isProCustomWeightsPackage(p) && (
                        <Tag color="purple" style={{ margin: 0 }}>
                          Pro
                        </Tag>
                      )}
                    </Space>
                  );
                },
              },
              {
                title: tr('Mã giao dịch', 'Transaction ref'),
                dataIndex: 'paymentRef',
                render: (v: string) => (
                  <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#475569' }}>
                    {v}
                  </span>
                ),
              },
              {
                title: tr('Lượt đăng còn lại', 'Remaining posts'),
                render: (_, r) => {
                  if (r.paymentStatus !== 'success') return '—';
                  const p = typeof r.package === 'object' ? (r.package as PremiumPackage) : null;
                  const isUnexpired = r.endAt ? new Date(r.endAt).getTime() > Date.now() : false;
                  const displayRemaining = isUnexpired ? (r.remainingPosts ?? 0) : 0;
                  const revoked = !isUnexpired ? (r.expiredUnusedPosts || r.remainingPosts || 0) : 0;
                  return (
                    <div>
                      <span
                        style={{
                          fontVariantNumeric: 'tabular-nums',
                          fontWeight: 600,
                          color: isUnexpired ? '#0f172a' : '#94a3b8',
                        }}
                      >
                        {displayRemaining}
                        {p?.postLimit ? ` / ${p.postLimit} ${tr('tin', 'posts')}` : ` ${tr('tin', 'posts')}`}
                      </span>
                      {revoked > 0 && (
                        <div style={{ fontSize: 11.5, color: '#d97706', marginTop: 2 }}>
                          {tr(`Đã trừ ${revoked} tin khi hết hạn`, `-${revoked} expired unused`)}
                        </div>
                      )}
                    </div>
                  );
                },
              },
              {
                title: tr('Thời hạn hiệu lực', 'Validity period'),
                render: (_, r) => {
                  if (!r.startAt || !r.endAt) return '—';
                  const locale = lang === 'EN' ? 'en-US' : 'vi-VN';
                  return (
                    <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 13 }}>
                      {new Date(r.startAt).toLocaleDateString(locale)} &rarr;{' '}
                      {new Date(r.endAt).toLocaleDateString(locale)}
                    </span>
                  );
                },
              },
              {
                title: tr('Trạng thái', 'Status'),
                render: (_, r) => {
                  if (r.paymentStatus === 'pending') {
                    return <Tag color="default">{tr('Chờ thanh toán', 'Pending')}</Tag>;
                  }
                  if (r.paymentStatus === 'failed') {
                    return <Tag color="error">{tr('Thanh toán thất bại', 'Failed')}</Tag>;
                  }
                  const isUnexpired = r.endAt ? new Date(r.endAt).getTime() > Date.now() : false;
                  if (!isUnexpired) {
                    return <Tag color="default">{tr('Đã hết hạn · Thu hồi lượt', 'Expired · Quota revoked')}</Tag>;
                  }
                  if ((r.remainingPosts ?? 0) <= 0) {
                    return <Tag color="processing">{tr('Còn hiệu lực · Hết lượt đăng', 'Active · 0 posts left')}</Tag>;
                  }
                  return <Tag color="success">{tr('Đang hiệu lực', 'Active')}</Tag>;
                },
              },
            ]}
          />
        </Card>
      )}
    </>
  );
}
