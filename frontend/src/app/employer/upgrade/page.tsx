'use client';

import { Button, Card, Space, Table, Tag, message } from 'antd';
import {
  CheckCircleFilled,
  CrownOutlined,
  SafetyCertificateOutlined,
  SlidersOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import EmployerNav from '@/components/employer/EmployerNav';
import { getErrorMessage } from '@/lib/error';
import { isCandidateSuggestionPackage, isProCustomWeightsPackage } from '@/lib/package-tier';
import { employerService } from '@/services/employer.service';
import type { PremiumPackage, RecruiterPremium } from '@/types';

export default function EmployerUpgradePage() {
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

  const payMutation = useMutation({
    mutationFn: employerService.createVnpayUrl,
    onSuccess: (res) => {
      window.location.href = res.paymentUrl;
    },
    onError: (err) => message.error(getErrorMessage(err, 'Không thể khởi tạo thanh toán VNPay')),
  });

  const list = packages?.items || [];
  const activePkgObj =
    activeSub?.subscription?.package && typeof activeSub.subscription.package === 'object'
      ? (activeSub.subscription.package as PremiumPackage)
      : null;
  const activePkgId = activePkgObj?._id || (activeSub?.subscription?.package as string | undefined);
  const displayEndAt = activeSub?.latestEndAt || activeSub?.subscription?.endAt;

  return (
    <div className="container section">
      <EmployerNav />

      <div className="section__head">
        <div>
          <h1 className="section__title">Nâng cấp gói dịch vụ Nhà tuyển dụng</h1>
          <p className="section__subtitle">
            Mở rộng hạn mức đăng tin, gợi ý ứng viên 105 điểm và tùy chỉnh trọng số 9 tiêu chí qua VNPay
          </p>
        </div>
        {activeSub?.active && (
          <Tag color="success" icon={<CrownOutlined />} style={{ padding: '6px 14px', fontSize: 13 }}>
            Đang dùng: <strong>{activePkgObj?.name || 'Gói Premium'}</strong> · Còn{' '}
            <strong>{activeSub.effectiveRemainingPosts ?? activeSub.subscription?.remainingPosts ?? 0}</strong>{' '}
            lượt đăng
            {displayEndAt ? ` · HSD ${new Date(displayEndAt).toLocaleDateString('vi-VN')}` : ''}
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
            features.push('Tùy chỉnh đầu điểm 9 tiêu chí gợi ý ứng viên');
          }

          let ctaLabel = 'Thanh toán qua VNPay';
          if (isCurrentPlan) {
            ctaLabel = 'Mua thêm lượt / Gia hạn';
          } else if (activeSub?.active && activePkgObj && pkg.price > activePkgObj.price) {
            ctaLabel = 'Nâng cấp qua VNPay';
          }

          return (
            <article
              key={pkg._id}
              className={`pricing-card${isFeatured ? ' is-featured' : ''}`}
            >
              {isFeatured && <span className="pricing-card__ribbon">Được chọn nhiều nhất</span>}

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
                        Đang sử dụng
                      </Tag>
                    )}
                    {hasCustomWeights ? (
                      <Tag color="purple" icon={<SlidersOutlined />} style={{ margin: 0 }}>
                        Custom 9 tiêu chí
                      </Tag>
                    ) : hasSuggestions ? (
                      <Tag color="blue" icon={<ThunderboltOutlined />} style={{ margin: 0 }}>
                        Gợi ý 105đ
                      </Tag>
                    ) : null}
                  </Space>
                </div>
                <div className="pricing-card__price" style={{ marginTop: 8 }}>
                  <strong>{pkg.price.toLocaleString('vi-VN')}</strong>
                  <span>VND</span>
                </div>
                <p className="pricing-card__meta">
                  Hiệu lực {pkg.durationDays} ngày · Tối đa {pkg.postLimit} tin đăng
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
                  type="default"
                  block
                  size="large"
                  loading={payMutation.isPending}
                  onClick={() => payMutation.mutate(pkg._id)}
                >
                  {ctaLabel}
                </Button>
                <p className="pricing-card__secure">
                  <SafetyCertificateOutlined /> Xác thực chữ ký số HMAC-SHA512
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {myOrders && myOrders.items.length > 0 && (
        <Card
          title="Lịch sử giao dịch & Hạn mức từng gói dịch vụ"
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
                title: 'Gói dịch vụ',
                render: (_, r) => {
                  const p = typeof r.package === 'object' ? (r.package as PremiumPackage) : null;
                  return (
                    <Space size={6} wrap>
                      <strong style={{ color: '#0f172a' }}>{p?.name || 'Gói dịch vụ'}</strong>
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
                title: 'Mã giao dịch',
                dataIndex: 'paymentRef',
                render: (v: string) => (
                  <span style={{ fontFamily: 'monospace', fontSize: 12, color: '#475569' }}>
                    {v}
                  </span>
                ),
              },
              {
                title: 'Lượt đăng còn lại',
                render: (_, r) => {
                  if (r.paymentStatus !== 'success') return '—';
                  const p = typeof r.package === 'object' ? (r.package as PremiumPackage) : null;
                  return (
                    <span style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
                      {r.remainingPosts ?? 0}
                      {p?.postLimit ? ` / ${p.postLimit} tin` : ' tin'}
                    </span>
                  );
                },
              },
              {
                title: 'Thời hạn hiệu lực',
                render: (_, r) => {
                  if (!r.startAt || !r.endAt) return '—';
                  return (
                    <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 13 }}>
                      {new Date(r.startAt).toLocaleDateString('vi-VN')} &rarr;{' '}
                      {new Date(r.endAt).toLocaleDateString('vi-VN')}
                    </span>
                  );
                },
              },
              {
                title: 'Trạng thái',
                render: (_, r) => {
                  if (r.paymentStatus === 'pending') {
                    return <Tag color="default">Chờ thanh toán</Tag>;
                  }
                  if (r.paymentStatus === 'failed') {
                    return <Tag color="error">Thanh toán thất bại</Tag>;
                  }
                  const isUnexpired = r.endAt ? new Date(r.endAt).getTime() > Date.now() : false;
                  if (!isUnexpired) {
                    return <Tag color="default">Đã hết hạn</Tag>;
                  }
                  if ((r.remainingPosts ?? 0) <= 0) {
                    return <Tag color="processing">Còn hiệu lực · Hết lượt đăng</Tag>;
                  }
                  return <Tag color="success">Đang hiệu lực</Tag>;
                },
              },
            ]}
          />
        </Card>
      )}
    </div>
  );
}
