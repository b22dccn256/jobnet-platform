'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button, Card, Form, Input, Space, Tag, Upload, message } from 'antd';
import {
  CrownOutlined,
  FileAddOutlined,
  ProfileOutlined,
  TeamOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import SmartAvatar from '@/components/common/SmartAvatar';
import EmployerNav from '@/components/employer/EmployerNav';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { applicationsService } from '@/services/applications.service';
import { cvService } from '@/services/cv.service';
import { employerService } from '@/services/employer.service';
import { jobsService } from '@/services/jobs.service';
import { setCompany } from '@/store/authSlice';

export default function EmployerDashboardPage() {
  const { tr } = useLanguage();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();

  const { data: company, isLoading } = useQuery({
    queryKey: ['myCompany'],
    queryFn: () => employerService.getMyCompany().catch(() => null),
  });

  useEffect(() => {
    if (company !== undefined) {
      dispatch(setCompany(company));
    }
  }, [company, dispatch]);

  const { data: jobs } = useQuery({
    queryKey: ['employerJobsSummary'],
    queryFn: () => jobsService.getMyJobs({ limit: 1 }),
  });

  const { data: apps } = useQuery({
    queryKey: ['employerAppsSummary'],
    queryFn: () => applicationsService.getEmployerApplications({ limit: 1 }),
  });

  const { data: activeSub } = useQuery({
    queryKey: ['activePremium'],
    queryFn: () => employerService.getActivePremium(),
  });

  const saveMutation = useMutation({
    mutationFn: (values: {
      name: string;
      industry?: string;
      size?: string;
      address?: string;
      website?: string;
      description?: string;
      logo?: string;
    }) =>
      company
        ? employerService.updateCompany(company._id, values)
        : employerService.createCompany(values),
    onSuccess: (saved) => {
      dispatch(setCompany(saved));
      queryClient.invalidateQueries({ queryKey: ['myCompany'] });
      message.success(tr('Đã lưu hồ sơ doanh nghiệp', 'Company profile saved'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể lưu hồ sơ công ty', 'Could not save company profile'))),
  });

  return (
    <div className="container section">
      <EmployerNav />

      <div className="section__head">
        <div>
          <h1 className="section__title">{tr('Bảng điều khiển Nhà tuyển dụng', 'Employer Dashboard')}</h1>
          <p className="section__subtitle">
            {tr(
              'Quản lý thương hiệu tuyển dụng, hạn mức đăng tin và hiệu quả thu hút hồ sơ',
              'Manage your employer brand, posting quota, and applicant pipeline',
            )}
          </p>
        </div>
        <Link href="/employer/jobs/new">
          <Button type="primary" icon={<FileAddOutlined />}>
            {tr('Đăng tin mới', 'Post a job')}
          </Button>
        </Link>
      </div>

      <div className="sugg-kpi-grid">
        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon">
            <ProfileOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">{tr('Tin tuyển dụng đã đăng', 'Posted jobs')}</div>
            <strong className="sugg-kpi-card__value">{jobs?.total ?? 0}</strong>
          </div>
        </div>

        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon" style={{ background: '#059669' }}>
            <TeamOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">{tr('Hồ sơ ứng viên nhận được', 'Applications received')}</div>
            <strong className="sugg-kpi-card__value">{apps?.total ?? 0}</strong>
          </div>
        </div>

        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon" style={{ background: '#d97706' }}>
            <CrownOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">{tr('Gói dịch vụ đăng tin', 'Subscription plan')}</div>
            <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 4 }}>
              {activeSub?.active ? (
                <>
                  <strong style={{ fontSize: 14, color: '#0f172a' }}>
                    {activeSub.subscription?.package &&
                    typeof activeSub.subscription.package === 'object'
                      ? activeSub.subscription.package.name
                      : tr('Gói Premium', 'Premium Plan')}
                  </strong>
                  <Space size={6} wrap>
                    {(activeSub.effectiveRemainingPosts ??
                      activeSub.subscription?.remainingPosts ??
                      0) > 0 ? (
                      <Tag color="success" style={{ margin: 0 }}>
                        {tr('Còn', '')}{' '}
                        {activeSub.effectiveRemainingPosts ??
                          activeSub.subscription?.remainingPosts}{' '}
                        {tr('lượt đăng', 'posts left')}
                        {(activeSub.activePackagesCount ?? 0) > 1
                          ? ` (${activeSub.activePackagesCount} ${tr('gói', 'plans')})`
                          : ''}
                      </Tag>
                    ) : (
                      <Link href="/employer/upgrade">
                        <Tag color="warning" style={{ margin: 0, cursor: 'pointer' }}>
                          {tr('Hết lượt đăng · Mua thêm →', 'Out of posts · Buy more →')}
                        </Tag>
                      </Link>
                    )}
                    {activeSub.canCustomizeWeights && (
                      <Tag color="purple" style={{ margin: 0 }}>
                        {tr('Custom 9 tiêu chí', 'Custom 9 criteria')}
                      </Tag>
                    )}
                  </Space>
                </>
              ) : activeSub?.hasEverPurchased ? (
                <Link href="/employer/upgrade">
                  <Tag color="error" style={{ margin: 0, cursor: 'pointer' }}>
                    {tr('Gói đã hết hạn · Gia hạn →', 'Plan expired · Renew →')}
                  </Tag>
                </Link>
              ) : (
                <Space size={6} wrap>
                  <Tag color="blue" style={{ margin: 0 }}>
                    {tr('Miễn phí: Còn', 'Free:')} {activeSub?.freeRemainingPosts ?? 2}/
                    {activeSub?.freeQuotaTotal ?? 2} {tr('lượt', 'posts')}
                  </Tag>
                  <Link href="/employer/upgrade">
                    <Tag color="warning" style={{ margin: 0, cursor: 'pointer' }}>
                      {tr('Nâng cấp gói →', 'Upgrade plan →')}
                    </Tag>
                  </Link>
                </Space>
              )}
            </div>
          </div>
        </div>
      </div>

      <Card
        title={
          company
            ? tr('Hồ sơ thương hiệu doanh nghiệp', 'Company brand profile')
            : tr('Khởi tạo hồ sơ doanh nghiệp (Bắt buộc trước khi đăng tin)', 'Create company profile (Required before posting jobs)')
        }
        style={{ borderRadius: 14 }}
      >
        {isLoading ? (
          <p>{tr('Đang tải thông tin doanh nghiệp...', 'Loading company profile...')}</p>
        ) : (
          <Form
            layout="vertical"
            initialValues={company || {}}
            onFinish={(v) => saveMutation.mutate(v)}
          >
            {company && (
              <div className="company-logo-row">
                <SmartAvatar
                  src={company.logo}
                  name={company.name}
                  className="job-card__logo"
                  style={{ width: 64, height: 64, fontSize: 24, borderRadius: 14 }}
                />
                <div>
                  <strong style={{ display: 'block', marginBottom: 4 }}>{company.name}</strong>
                  <Upload
                    maxCount={1}
                    showUploadList={false}
                    beforeUpload={async (file) => {
                      try {
                        const up = await cvService.uploadFile(file, 'company');
                        saveMutation.mutate({ name: company.name, logo: up.key });
                      } catch (err) {
                        message.error(getErrorMessage(err, tr('Tải logo thất bại', 'Logo upload failed')));
                      }
                      return false;
                    }}
                  >
                    <Button size="small" icon={<UploadOutlined />}>
                      {tr('Đổi logo công ty', 'Change company logo')}
                    </Button>
                  </Upload>
                </div>
              </div>
            )}

            <div className="form-grid-2">
              <Form.Item name="name" label={tr('Tên doanh nghiệp', 'Company name')} rules={[{ required: true }]}>
                <Input placeholder={tr('Công ty TNHH Giải pháp Số SME', 'SME Digital Solutions Co., Ltd')} />
              </Form.Item>
              <Form.Item name="industry" label={tr('Lĩnh vực hoạt động', 'Industry')}>
                <Input placeholder={tr('Công nghệ thông tin', 'Information Technology')} />
              </Form.Item>
              <Form.Item name="size" label={tr('Quy mô nhân sự', 'Company size')}>
                <Input placeholder={tr('20 - 50 nhân viên', '20 - 50 employees')} />
              </Form.Item>
              <Form.Item name="address" label={tr('Địa chỉ trụ sở', 'Headquarters address')}>
                <Input placeholder={tr('Quận Cầu Giấy, Hà Nội', 'Cau Giay District, Hanoi')} />
              </Form.Item>
              <Form.Item name="website" label={tr('Website chính thức', 'Official website')}>
                <Input placeholder="https://example.com" />
              </Form.Item>
            </div>
            <Form.Item name="description" label={tr('Giới thiệu doanh nghiệp & văn hóa', 'Company overview & culture')}>
              <Input.TextArea rows={4} />
            </Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" loading={saveMutation.isPending}>
                {company ? tr('Lưu hồ sơ công ty', 'Save company profile') : tr('Tạo hồ sơ công ty', 'Create company profile')}
              </Button>
              {company && (
                <Link href={`/companies/${company._id}`}>
                  <Button>{tr('Xem trang công khai', 'View public page')}</Button>
                </Link>
              )}
            </Space>
          </Form>
        )}
      </Card>
    </div>
  );
}
