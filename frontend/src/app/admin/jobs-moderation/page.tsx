'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Card, Form, Input, Modal, Select, Space, Table, Tag, message } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import AdminNav from '@/components/admin/AdminNav';
import { getErrorMessage } from '@/lib/error';
import { formatSalary } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { adminService } from '@/services/admin.service';
import type { Job, JobStatus } from '@/types';

const STATUS_MAP: Record<JobStatus, { vi: string; en: string; color: string }> = {
  pending: { vi: 'Chờ kiểm duyệt', en: 'Pending', color: 'warning' },
  approved: { vi: 'Đang hiển thị', en: 'Approved', color: 'success' },
  rejected: { vi: 'Đã từ chối', en: 'Rejected', color: 'error' },
  closed: { vi: 'Đã đóng', en: 'Closed', color: 'default' },
};

export default function AdminJobsModerationPage() {
  const { lang, tr } = useLanguage();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<JobStatus | undefined>('pending');
  const [rejectTarget, setRejectTarget] = useState<Job | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['adminJobs', statusFilter],
    queryFn: () => adminService.getJobs({ status: statusFilter, limit: 50 }),
  });

  const moderateMutation = useMutation({
    mutationFn: ({ id, approve, reason }: { id: string; approve: boolean; reason?: string }) =>
      adminService.moderateJob(id, { approve, reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['adminJobs'] });
      queryClient.invalidateQueries({ queryKey: ['adminReports'] });
      setRejectTarget(null);
      message.success(tr('Đã cập nhật trạng thái kiểm duyệt tin tuyển dụng', 'Job moderation status updated'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Thao tác thất bại', 'Action failed'))),
  });

  return (
    <div className="container section">
      <AdminNav />

      <div className="section__head">
        <div>
          <h1 className="section__title">{tr('Kiểm duyệt tin tuyển dụng', 'Job Postings Moderation')}</h1>
          <p className="section__subtitle">
            {tr(
              'Đảm bảo tính minh bạch của tin đăng trước khi đồng bộ lên chỉ mục tìm kiếm',
              'Ensure job quality and transparency before syncing to the search index',
            )}
          </p>
        </div>
        <Select<JobStatus>
          allowClear
          placeholder={tr('Tất cả trạng thái', 'All statuses')}
          style={{ width: 200 }}
          value={statusFilter}
          onChange={(v) => setStatusFilter(v)}
          options={[
            { value: 'pending', label: tr('Chờ kiểm duyệt', 'Pending') },
            { value: 'approved', label: tr('Đang hiển thị', 'Approved') },
            { value: 'rejected', label: tr('Đã từ chối', 'Rejected') },
            { value: 'closed', label: tr('Đã đóng', 'Closed') },
          ]}
        />
      </div>

      <Card style={{ borderRadius: 14 }}>
        <Table<Job>
          rowKey="_id"
          loading={isLoading}
          dataSource={data?.items || []}
          scroll={{ x: 760 }}
          columns={[
            {
              title: tr('Tiêu đề tin', 'Job title'),
              dataIndex: 'title',
              render: (val, r) => (
                <Link href={`/jobs/${r._id}`} style={{ fontWeight: 600 }}>
                  {val}
                </Link>
              ),
            },
            {
              title: tr('Doanh nghiệp', 'Company'),
              render: (_, r) => (typeof r.company === 'object' && r.company ? r.company.name : '–'),
            },
            {
              title: tr('Mức lương', 'Salary'),
              render: (_, r) => (
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatSalary(r.salaryMin, r.salaryMax, lang)}
                </span>
              ),
            },
            {
              title: tr('Trạng thái', 'Status'),
              render: (_, r) => {
                const st = STATUS_MAP[r.status];
                return (
                  <Tag color={st?.color || 'default'}>
                    {st ? tr(st.vi, st.en) : r.status}
                  </Tag>
                );
              },
            },
            {
              title: tr('Xét duyệt', 'Review'),
              render: (_, r) => (
                <Space>
                  {r.status !== 'approved' && (
                    <Button
                      type="primary"
                      size="small"
                      onClick={() => moderateMutation.mutate({ id: r._id, approve: true })}
                    >
                      {tr('Duyệt hiển thị', 'Approve')}
                    </Button>
                  )}
                  {r.status !== 'rejected' && (
                    <Button danger size="small" onClick={() => setRejectTarget(r)}>
                      {tr('Từ chối', 'Reject')}
                    </Button>
                  )}
                </Space>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title={`${tr('Từ chối tin:', 'Reject job:')} ${rejectTarget?.title || ''}`}
        open={Boolean(rejectTarget)}
        onCancel={() => setRejectTarget(null)}
        footer={null}
      >
        <Form
          layout="vertical"
          onFinish={(v) => {
            if (!rejectTarget) return;
            moderateMutation.mutate({ id: rejectTarget._id, approve: false, reason: v.reason });
          }}
        >
          <Form.Item
            name="reason"
            label={tr('Lý do từ chối (hiển thị cho nhà tuyển dụng)', 'Rejection reason (visible to employer)')}
            rules={[{ required: true, message: tr('Vui lòng nhập lý do từ chối', 'Please enter a rejection reason') }]}
          >
            <Input.TextArea
              rows={3}
              placeholder={tr('Thông tin mức lương hoặc mô tả công việc chưa minh bạch...', 'Salary range or job description lacks clarity...')}
            />
          </Form.Item>
          <Button danger type="primary" htmlType="submit" loading={moderateMutation.isPending} block>
            {tr('Xác nhận từ chối', 'Confirm rejection')}
          </Button>
        </Form>
      </Modal>
    </div>
  );
}
