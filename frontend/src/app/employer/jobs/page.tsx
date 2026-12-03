'use client';

import Link from 'next/link';
import { Button, Card, Popconfirm, Space, Table, Tag, Tooltip, message } from 'antd';
import { CrownOutlined, FileAddOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import EmployerNav from '@/components/employer/EmployerNav';
import { formatSalary } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { employerService } from '@/services/employer.service';
import { jobsService } from '@/services/jobs.service';
import type { Job, JobStatus } from '@/types';

const STATUS_BADGE: Record<JobStatus, { color: string; vi: string; en: string }> = {
  pending: { color: 'warning', vi: 'Chờ duyệt', en: 'Pending' },
  approved: { color: 'success', vi: 'Đang hiển thị', en: 'Approved' },
  rejected: { color: 'error', vi: 'Bị từ chối', en: 'Rejected' },
  closed: { color: 'default', vi: 'Đã đóng', en: 'Closed' },
};

export default function EmployerJobsPage() {
  const { lang, tr } = useLanguage();
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['myEmployerJobs'],
    queryFn: () => jobsService.getMyJobs({ limit: 50 }),
  });

  const { data: activeSub } = useQuery({
    queryKey: ['activePremium'],
    queryFn: () => employerService.getActivePremium(),
  });

  const closeMutation = useMutation({
    mutationFn: jobsService.closeJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myEmployerJobs'] });
      queryClient.invalidateQueries({ queryKey: ['employerJobsSummary'] });
      message.success(tr('Đã đóng tin tuyển dụng', 'Job closed'));
    },
  });

  const deleteMutation = useMutation({
    mutationFn: jobsService.deleteJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myEmployerJobs'] });
      queryClient.invalidateQueries({ queryKey: ['employerJobsSummary'] });
      queryClient.invalidateQueries({ queryKey: ['activePremium'] });
      message.success(tr('Đã xóa tin tuyển dụng', 'Job deleted'));
    },
  });

  const remainingQuota =
    activeSub?.effectiveRemainingPosts ??
    (activeSub?.active ? activeSub.subscription?.remainingPosts ?? 0 : 2);

  return (
    <div className="container section">
      <EmployerNav />

      <div className="section__head">
        <div>
          <h1 className="section__title">{tr('Quản lý tin tuyển dụng', 'Manage Job Postings')}</h1>
          <p className="section__subtitle">
            {tr(
              'Theo dõi trạng thái xét duyệt, chỉnh sửa hoặc đóng các vị trí đã đủ nhân sự',
              'Track approval status, edit postings, or close filled positions',
            )}
          </p>
        </div>
        <Space size={10} wrap>
          {activeSub && (
            remainingQuota > 0 ? (
              <Tag color="processing" style={{ padding: '4px 10px', margin: 0 }}>
                {tr(`Còn ${remainingQuota} lượt đăng tin`, `${remainingQuota} posts left`)}
              </Tag>
            ) : (
              <Link href="/employer/upgrade">
                <Tag color="warning" icon={<CrownOutlined />} style={{ padding: '4px 10px', margin: 0, cursor: 'pointer' }}>
                  {tr('Hết lượt đăng · Mua thêm', 'Out of posts · Buy more')}
                </Tag>
              </Link>
            )
          )}
          <Link href="/employer/jobs/new">
            <Button type="primary" icon={<FileAddOutlined />}>
              {tr('Đăng tin mới', 'Post a job')}
            </Button>
          </Link>
        </Space>
      </div>

      <Card style={{ borderRadius: 14 }}>
        <Table<Job>
          rowKey="_id"
          loading={isLoading}
          dataSource={data?.items || []}
          scroll={{ x: 720 }}
          columns={[
            {
              title: tr('Vị trí tuyển dụng', 'Job title'),
              dataIndex: 'title',
              render: (val, r) => (
                <Link href={`/employer/jobs/${r._id}`} style={{ fontWeight: 600 }}>
                  {val}
                </Link>
              ),
            },
            {
              title: tr('Mức lương', 'Salary'),
              render: (_, r) => (
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatSalary(r.salaryMin, r.salaryMax, lang)}
                </span>
              ),
            },
            { title: tr('Địa điểm', 'Location'), dataIndex: 'location' },
            {
              title: tr('Trạng thái', 'Status'),
              render: (_, r) => {
                const badge = STATUS_BADGE[r.status];
                const label = tr(badge.vi, badge.en);
                return r.rejectReason ? (
                  <Tooltip title={`${tr('Lý do:', 'Reason:')} ${r.rejectReason}`}>
                    <Tag color={badge.color}>{label}</Tag>
                  </Tooltip>
                ) : (
                  <Tag color={badge.color}>{label}</Tag>
                );
              },
            },
            {
              title: tr('Thao tác', 'Actions'),
              render: (_, r) => (
                <Space wrap>
                  <Link href={`/employer/jobs/${r._id}`}>
                    <Button size="small">{tr('Sửa', 'Edit')}</Button>
                  </Link>
                  {r.status === 'approved' && (
                    <Button size="small" onClick={() => closeMutation.mutate(r._id)}>
                      {tr('Đóng tin', 'Close')}
                    </Button>
                  )}
                  <Popconfirm title={tr('Xóa tin này?', 'Delete this job?')} onConfirm={() => deleteMutation.mutate(r._id)}>
                    <Button size="small" danger>
                      {tr('Xóa', 'Delete')}
                    </Button>
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
