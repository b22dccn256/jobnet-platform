'use client';

import { Button, Card, Skeleton, Space, Statistic, Tag, message } from 'antd';
import {
  BankOutlined,
  CloudDownloadOutlined,
  DollarCircleOutlined,
  FileDoneOutlined,
  MailOutlined,
  SyncOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { adminService } from '@/services/admin.service';

export default function AdminReportsPage() {
  const { tr } = useLanguage();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['adminReports'],
    queryFn: () => adminService.getReports(),
  });

  const recalcMutation = useMutation({
    mutationFn: adminService.recalculateMarket,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['marketOverview'] });
      message.success(
        tr(
          'Đã tổng hợp lại chỉ số thị trường (trung bình & trung vị)',
          'Market metrics recalculated (mean & median)',
        ),
      );
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể tổng hợp', 'Recalculation failed'))),
  });

  const syncMutation = useMutation({
    mutationFn: () => adminService.syncMarketSources(2),
    onSuccess: (res: { syncedCount?: number; totalAnalyzedJobs?: number }) => {
      queryClient.invalidateQueries({ queryKey: ['marketOverview'] });
      message.success(
        tr(
          `Đã thu thập ${res?.syncedCount ?? 0} tin tham khảo (tổng ${res?.totalAnalyzedJobs ?? 0} tin phân tích TF-IDF)`,
          `Synced ${res?.syncedCount ?? 0} reference jobs (${res?.totalAnalyzedJobs ?? 0} total analyzed with TF-IDF)`,
        ),
      );
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể thu thập nguồn ngoài', 'External sync failed'))),
  });

  const digestMutation = useMutation({
    mutationFn: () => adminService.triggerJobDigest(24),
    onSuccess: (res) => {
      message.success(
        tr(
          `Đã chạy gửi Email Digest: ${res.emailsSent} email đã gửi (${res.recentJobs} việc mới trong 24h)`,
          `Job Digest completed: ${res.emailsSent} email(s) sent (${res.recentJobs} new jobs in 24h)`,
        ),
      );
    },
    onError: (err) =>
      message.error(getErrorMessage(err, tr('Không thể gửi Email Digest', 'Could not send Job Digest'))),
  });

  return (
    <>
      <div className="section__head">
        <div>
          <h1 className="section__title">{tr('Báo cáo hoạt động & Doanh thu VNPay', 'Platform Reports & VNPay Revenue')}</h1>
          <p className="section__subtitle">{tr('Số liệu tổng hợp toàn hệ thống theo thời gian thực', 'Real-time system-wide metrics')}</p>
        </div>
        <Space wrap>
          <Button
            type="primary"
            icon={<CloudDownloadOutlined />}
            loading={syncMutation.isPending}
            onClick={() => syncMutation.mutate()}
          >
            {tr('Thu thập web ngoài & Xu hướng', 'Sync External Jobs & Trends')}
          </Button>
          <Button
            icon={<SyncOutlined />}
            loading={recalcMutation.isPending}
            onClick={() => recalcMutation.mutate()}
          >
            {tr('Tính lại snapshot', 'Recalculate snapshot')}
          </Button>
          <Button
            icon={<MailOutlined />}
            loading={digestMutation.isPending}
            onClick={() => digestMutation.mutate()}
          >
            {tr('Gửi Email Digest (24h)', 'Send Job Digest (24h)')}
          </Button>
        </Space>
      </div>

      {isLoading || !data ? (
        <Card style={{ borderRadius: 14 }}>
          <Skeleton active paragraph={{ rows: 5 }} />
        </Card>
      ) : (
        <>
          <div className="sugg-kpi-grid admin-kpi-grid--4">
            <div className="sugg-kpi-card">
              <span className="sugg-kpi-card__icon" style={{ background: '#059669' }}>
                <DollarCircleOutlined />
              </span>
              <div>
                <div className="sugg-kpi-card__label">{tr('Tổng doanh thu VNPay', 'Total VNPay Revenue')}</div>
                <strong className="sugg-kpi-card__value">
                  {data.revenue.toLocaleString('vi-VN')} đ
                </strong>
                <div>
                  <Tag color="success" style={{ marginTop: 4 }}>
                    {data.premiumOrders} {tr('giao dịch thành công', 'successful orders')}
                  </Tag>
                </div>
              </div>
            </div>

            <div className="sugg-kpi-card">
              <span className="sugg-kpi-card__icon">
                <TeamOutlined />
              </span>
              <div>
                <div className="sugg-kpi-card__label">{tr('Tài khoản người dùng', 'User Accounts')}</div>
                <strong className="sugg-kpi-card__value">{data.users.total}</strong>
                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                  {tr('ỨV', 'Cand')}: {data.users.candidates} · {tr('NTD', 'Emp')}: {data.users.employers} · Admin: {data.users.admins}
                </div>
              </div>
            </div>

            <div className="sugg-kpi-card">
              <span className="sugg-kpi-card__icon" style={{ background: '#0284c7' }}>
                <BankOutlined />
              </span>
              <div>
                <div className="sugg-kpi-card__label">{tr('Doanh nghiệp đăng ký', 'Registered Companies')}</div>
                <strong className="sugg-kpi-card__value">{data.companies}</strong>
              </div>
            </div>

            <div className="sugg-kpi-card">
              <span className="sugg-kpi-card__icon" style={{ background: '#7c3aed' }}>
                <FileDoneOutlined />
              </span>
              <div>
                <div className="sugg-kpi-card__label">{tr('Tổng đơn ứng tuyển', 'Total Applications')}</div>
                <strong className="sugg-kpi-card__value">{data.applications}</strong>
              </div>
            </div>
          </div>

          <Card title={tr('Tình trạng tin tuyển dụng trên hệ thống', 'Job Postings Status Breakdown')} style={{ borderRadius: 14 }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 16,
              }}
            >
              <Statistic title={tr('Tổng số tin', 'Total jobs')} value={data.jobs.total} />
              <Statistic
                title={tr('Chờ kiểm duyệt', 'Pending review')}
                value={data.jobs.pending}
                valueStyle={{ color: '#d97706' }}
              />
              <Statistic
                title={tr('Đang hiển thị', 'Approved')}
                value={data.jobs.approved}
                valueStyle={{ color: '#059669' }}
              />
              <Statistic
                title={tr('Đã từ chối', 'Rejected')}
                value={data.jobs.rejected}
                valueStyle={{ color: '#dc2626' }}
              />
              <Statistic title={tr('Đã đóng', 'Closed')} value={data.jobs.closed} />
            </div>
          </Card>
        </>
      )}
    </>
  );
}
