'use client';

import Link from 'next/link';
import { Button, Card, Empty, Popconfirm, Skeleton, Tag, message } from 'antd';
import { CalendarOutlined, DollarCircleOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import SmartAvatar from '@/components/common/SmartAvatar';
import RoleGuard from '@/components/common/RoleGuard';
import { getErrorMessage } from '@/lib/error';
import { formatSalary } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { applicationsService } from '@/services/applications.service';
import type { ApplicationStatus } from '@/types';

const STATUS_COLOR: Record<ApplicationStatus, string> = {
  applied: 'processing',
  contacted: 'cyan',
  interview: 'warning',
  hired: 'success',
  rejected: 'error',
};

function AppliedJobsContent() {
  const { lang, tr } = useLanguage();
  const statusLabels: Record<ApplicationStatus, string> = {
    applied: tr('Đã nộp hồ sơ', 'Applied'),
    contacted: tr('Đã liên hệ', 'Contacted'),
    interview: tr('Mời phỏng vấn', 'Interview'),
    hired: tr('Trúng tuyển', 'Hired'),
    rejected: tr('Chưa phù hợp', 'Rejected'),
  };
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['myApplications'],
    queryFn: () => applicationsService.getMyApplications({ limit: 30 }),
  });

  const withdrawMutation = useMutation({
    mutationFn: applicationsService.withdraw,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myApplications'] });
      message.success(tr('Đã rút hồ sơ ứng tuyển', 'Application withdrawn'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể rút đơn', 'Could not withdraw'))),
  });

  return (
    <div className="container section">
      <div className="section__head">
        <div>
          <h1 className="section__title">{tr('Việc làm đã ứng tuyển', 'Applied Jobs')}</h1>
          <p className="section__subtitle">
            {tr('Theo dõi tiến độ phản hồi hồ sơ từ doanh nghiệp', 'Track your application status updates')}
          </p>
        </div>
        {data?.total ? (
          <Tag color="blue">
            {data.total} {tr('đơn ứng tuyển', 'applications')}
          </Tag>
        ) : null}
      </div>

      {isLoading ? (
        <Card style={{ borderRadius: 12 }}>
          <Skeleton active avatar paragraph={{ rows: 3 }} />
        </Card>
      ) : data?.items && data.items.length > 0 ? (
        <div className="emp-cand-list">
          {data.items.map((app) => {
            const job = typeof app.job === 'object' ? app.job : null;
            const comp = job && typeof job.company === 'object' ? job.company : null;
            const compName = comp?.name || job?.companyName || tr('Doanh nghiệp', 'Company');

            return (
              <div key={app._id} className="emp-cand-card">
                <div className="emp-cand-card__main">
                  <SmartAvatar
                    src={comp?.logo || job?.companyLogo}
                    name={compName}
                    className="job-card__logo"
                  />
                  <div className="emp-cand-card__info">
                    {job ? (
                      <Link href={`/jobs/${job._id}`} className="emp-cand-card__name" style={{ fontWeight: 600 }}>
                        {job.title}
                      </Link>
                    ) : (
                      <strong className="emp-cand-card__name">{tr('Tin tuyển dụng', 'Job Posting')}</strong>
                    )}
                    <div className="emp-cand-card__role">{compName}</div>
                    <div className="emp-cand-card__meta">
                      {job && (
                        <span>
                          <DollarCircleOutlined /> {formatSalary(job.salaryMin, job.salaryMax, lang)}
                        </span>
                      )}
                      {job?.location && (
                        <span>
                          <EnvironmentOutlined /> {job.location}
                        </span>
                      )}
                      <span>
                        <CalendarOutlined /> {tr('Ngày nộp:', 'Applied:')}{' '}
                        {new Date(app.appliedAt).toLocaleDateString(lang === 'EN' ? 'en-US' : 'vi-VN')}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="emp-cand-card__actions">
                  <Tag color={STATUS_COLOR[app.status]} style={{ margin: 0, padding: '4px 10px' }}>
                    {statusLabels[app.status] || app.status}
                  </Tag>
                  {app.status === 'applied' && (
                    <Popconfirm
                      title={tr('Rút đơn ứng tuyển này?', 'Withdraw this application?')}
                      onConfirm={() => withdrawMutation.mutate(app._id)}
                    >
                      <Button danger size="small">
                        {tr('Rút đơn', 'Withdraw')}
                      </Button>
                    </Popconfirm>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card style={{ borderRadius: 14 }}>
          <Empty description={tr('Bạn chưa ứng tuyển công việc nào', "You haven't applied to any jobs yet")}>
            <Link href="/jobs">
              <Button type="primary">{tr('Khám phá việc làm ngay', 'Explore Jobs')}</Button>
            </Link>
          </Empty>
        </Card>
      )}
    </div>
  );
}

export default function AppliedJobsPage() {
  return (
    <RoleGuard allowedRoles={['candidate']}>
      <AppliedJobsContent />
    </RoleGuard>
  );
}
