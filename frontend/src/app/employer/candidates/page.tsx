'use client';

import { useMemo, useState } from 'react';
import {
  Button,
  Card,
  Empty,
  Form,
  Input,
  Modal,
  Radio,
  Select,
  Space,
  Skeleton,
  Tag,
  message,
} from 'antd';
import {
  ArrowRightOutlined,
  CalendarOutlined,
  EnvironmentOutlined,
  FilterOutlined,
  MailOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import EmployerNav from '@/components/employer/EmployerNav';
import CandidateOverviewModal from '@/components/employer/CandidateOverviewModal';
import SmartAvatar from '@/components/common/SmartAvatar';
import { getErrorMessage } from '@/lib/error';
import { getLevelLabel } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { applicationsService } from '@/services/applications.service';
import { employerService } from '@/services/employer.service';
import { jobsService } from '@/services/jobs.service';
import type { ApplicationStatus, JobLevel, User } from '@/types';

const STATUS_OPTIONS: Array<{ value: ApplicationStatus; vi: string; en: string; color: string }> = [
  { value: 'applied', vi: 'Mới ứng tuyển', en: 'Applied', color: 'blue' },
  { value: 'contacted', vi: 'Đã liên hệ', en: 'Contacted', color: 'cyan' },
  { value: 'interview', vi: 'Mời phỏng vấn', en: 'Interview', color: 'gold' },
  { value: 'hired', vi: 'Trúng tuyển', en: 'Hired', color: 'green' },
  { value: 'rejected', vi: 'Không phù hợp', en: 'Rejected', color: 'red' },
];

export default function EmployerCandidatesPage() {
  const { lang, tr } = useLanguage();
  const queryClient = useQueryClient();
  const [selectedJob, setSelectedJob] = useState<string | undefined>(undefined);
  const [keyword, setKeyword] = useState('');
  const [levelFilter, setLevelFilter] = useState<JobLevel | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');
  const [previewCandidate, setPreviewCandidate] = useState<{
    id: string;
    cvUrl?: string;
  } | null>(null);
  const [emailTarget, setEmailTarget] = useState<{ email: string; fullName?: string } | null>(null);

  const { data: myJobs } = useQuery({
    queryKey: ['myEmployerJobs'],
    queryFn: () => jobsService.getMyJobs({ limit: 50 }),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['employerApplications', selectedJob],
    queryFn: () => applicationsService.getEmployerApplications({ jobId: selectedJob, limit: 50 }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ApplicationStatus }) =>
      applicationsService.updateStatus(id, { status, notifyByEmail: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employerApplications'] });
      message.success(tr('Đã cập nhật trạng thái hồ sơ ứng viên', 'Candidate status updated'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Cập nhật thất bại', 'Update failed'))),
  });

  const mailMutation = useMutation({
    mutationFn: employerService.sendEmail,
    onSuccess: () => {
      message.success(tr('Đã gửi email cho ứng viên', 'Email sent to candidate'));
      setEmailTarget(null);
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Gửi email thất bại', 'Failed to send email'))),
  });

  const filteredItems = useMemo(() => {
    const raw = data?.items || [];
    return raw.filter((app) => {
      const u = typeof app.user === 'object' ? (app.user as User) : null;
      if (statusFilter !== 'all' && app.status !== statusFilter) return false;
      if (levelFilter !== 'all' && u?.desiredLevel !== levelFilter) return false;
      if (keyword.trim()) {
        const q = keyword.trim().toLowerCase();
        const hay = `${u?.fullName || ''} ${u?.email || ''} ${u?.desiredTitle || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [data?.items, keyword, levelFilter, statusFilter]);

  return (
    <div className="container section">
      <EmployerNav />

      <div className="section__head" style={{ marginBottom: 16 }}>
        <div>
          <h1 className="section__title">{tr('Quản lý hồ sơ ứng viên ứng tuyển', 'Manage Job Applications')}</h1>
          <p className="section__subtitle">
            {tr(
              'Sàng lọc theo tin tuyển dụng, xem nhanh tổng quan CV và phản hồi trạng thái',
              'Filter by job posting, preview candidate CVs, and update application status',
            )}
          </p>
        </div>
      </div>

      {/* Top Filter Bar matching Hình 3.12 */}
      <Card style={{ borderRadius: 14, marginBottom: 20 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 12,
          }}
        >
          <Input
            size="large"
            allowClear
            prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
            placeholder={tr('Nhập tên hoặc email ứng viên...', 'Search candidate name or email...')}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
          <Select
            size="large"
            allowClear
            placeholder={tr('Lọc theo tin tuyển dụng', 'Filter by job posting')}
            value={selectedJob}
            onChange={(v) => setSelectedJob(v)}
            options={(myJobs?.items || []).map((j) => ({ value: j._id, label: j.title }))}
          />
          <Select
            size="large"
            value={statusFilter}
            onChange={(v) => setStatusFilter(v)}
            options={[
              { value: 'all', label: tr('Tất cả trạng thái', 'All statuses') },
              ...STATUS_OPTIONS.map((s) => ({ value: s.value, label: tr(s.vi, s.en) })),
            ]}
          />
        </div>
      </Card>

      <div className="emp-cand-layout">
        {/* Left filter sidebar matching Hình 3.12 */}
        <aside className="cv-card emp-cand-sidebar">
          <div style={{ fontWeight: 700, marginBottom: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
            <FilterOutlined style={{ color: '#2563eb' }} /> {tr('Trình độ ứng viên', 'Candidate level')}
          </div>
          <Radio.Group
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            style={{ display: 'grid', gap: 10 }}
          >
            <Radio value="all">{tr('Tất cả trình độ', 'All levels')}</Radio>
            <Radio value="intern">{tr('Thực tập sinh (Intern)', 'Intern')}</Radio>
            <Radio value="junior">Junior</Radio>
            <Radio value="middle">Middle</Radio>
            <Radio value="senior">Senior</Radio>
          </Radio.Group>
        </aside>

        {/* Candidate cards list */}
        <div className="emp-cand-list">
          {isLoading ? (
            <Card>
              <Skeleton active avatar paragraph={{ rows: 3 }} />
            </Card>
          ) : filteredItems.length === 0 ? (
            <Card style={{ borderRadius: 14 }}>
              <Empty description={tr('Không tìm thấy hồ sơ ứng viên phù hợp với bộ lọc', 'No matching applications found')} />
            </Card>
          ) : (
            filteredItems.map((app) => {
              const u = typeof app.user === 'object' ? (app.user as User) : null;
              const jobObj = typeof app.job === 'object' ? app.job : null;
              const name = u?.fullName || u?.email || tr('Ứng viên', 'Candidate');

              return (
                <div key={app._id} className="emp-cand-card">
                  <div className="emp-cand-card__main">
                    <SmartAvatar
                      src={u?.avatar}
                      name={name}
                      className="emp-cand-card__avatar"
                    />

                    <div className="emp-cand-card__info">
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                        <strong className="emp-cand-card__name">{name}</strong>
                        {u?.desiredLevel && (
                          <Tag color="blue">{getLevelLabel(u.desiredLevel, lang)}</Tag>
                        )}
                        {app.cvUrl && <Tag color="cyan">{tr('Đính kèm file CV', 'Attached CV')}</Tag>}
                      </div>
                      <div className="emp-cand-card__role">
                        {u?.desiredTitle || tr('Ứng viên', 'Candidate')}
                        {jobObj ? ` · ${tr('Ứng tuyển:', 'Applied to:')} ${jobObj.title}` : ''}
                      </div>
                      <div className="emp-cand-card__meta">
                        {u?.desiredLocation && (
                          <span>
                            <EnvironmentOutlined /> {u.desiredLocation}
                          </span>
                        )}
                        <span>
                          <CalendarOutlined />{' '}
                          {new Date(app.appliedAt || app.createdAt || Date.now()).toLocaleDateString(
                            lang === 'EN' ? 'en-US' : 'vi-VN',
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="emp-cand-card__actions">
                    <Select<ApplicationStatus>
                      value={app.status}
                      style={{ width: 150 }}
                      onChange={(status) => statusMutation.mutate({ id: app._id, status })}
                      options={STATUS_OPTIONS.map((s) => ({ value: s.value, label: tr(s.vi, s.en) }))}
                    />
                    {u && (
                      <>
                        <Button
                          icon={<MailOutlined />}
                          onClick={() => setEmailTarget({ email: u.email, fullName: u.fullName })}
                        >
                          Email
                        </Button>
                        <Button
                          type="primary"
                          ghost
                          onClick={() => setPreviewCandidate({ id: u._id, cvUrl: app.cvUrl })}
                        >
                          {tr('Xem hồ sơ', 'View CV')} <ArrowRightOutlined />
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Candidate Overview Modal matching Hình 3.13 */}
      <CandidateOverviewModal
        candidateId={previewCandidate?.id || null}
        attachedCvUrl={previewCandidate?.cvUrl}
        onClose={() => setPreviewCandidate(null)}
        onSendEmail={(target) => {
          setPreviewCandidate(null);
          setEmailTarget(target);
        }}
      />

      <Modal
        title={tr(`Gửi email tới ${emailTarget?.fullName || emailTarget?.email || ''}`, `Send email to ${emailTarget?.fullName || emailTarget?.email || ''}`)}
        open={Boolean(emailTarget)}
        onCancel={() => setEmailTarget(null)}
        footer={null}
      >
        <Form
          layout="vertical"
          initialValues={{
            subject: tr(
              'Thư mời phỏng vấn từ nhà tuyển dụng qua JobNet',
              'Interview invitation from employer via JobNet',
            ),
          }}
          onFinish={(v) => {
            if (!emailTarget) return;
            mailMutation.mutate({
              to: emailTarget.email,
              subject: v.subject,
              html: `<p>${String(v.body || '').replace(/\n/g, '<br/>')}</p>`,
            });
          }}
        >
          <Form.Item name="subject" label={tr('Tiêu đề', 'Subject')} rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="body" label={tr('Nội dung email', 'Message')} rules={[{ required: true }]}>
            <Input.TextArea
              rows={5}
              placeholder={tr('Thời gian, hình thức và địa điểm phỏng vấn...', 'Interview date, format, and location...')}
            />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={mailMutation.isPending} block>
            {tr('Gửi email ngay', 'Send email now')}
          </Button>
        </Form>
      </Modal>
    </div>
  );
}
