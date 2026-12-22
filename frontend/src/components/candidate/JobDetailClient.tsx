'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Button,
  Card,
  Form,
  Input,
  Modal,
  Radio,
  Space,
  Tag,
  Tooltip,
  Upload,
  message,
} from 'antd';
import {
  ArrowLeftOutlined,
  BankOutlined,
  BookOutlined,
  CalendarOutlined,
  ClockCircleOutlined,
  CopyOutlined,
  DollarCircleOutlined,
  EnvironmentOutlined,
  FilePdfOutlined,
  GlobalOutlined,
  HeartFilled,
  HeartOutlined,
  InboxOutlined,
  LaptopOutlined,
  SendOutlined,
  TrophyOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import SmartAvatar from '@/components/common/SmartAvatar';
import JobCardItem from '@/components/common/JobCardItem';
import { Reveal } from '@/components/common/MotionPrimitives';

const CvPaperPreview = dynamic(() => import('@/components/candidate/CvPaperPreview'), {
  ssr: false,
  loading: () => <p>Đang tải bản xem trước CV...</p>,
});
import { getErrorMessage } from '@/lib/error';
import { formatSalary, getLevelLabel, getWorkModeLabel, localizeCategoryName } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { applicationsService } from '@/services/applications.service';
import { cvService } from '@/services/cv.service';
import { jobsService } from '@/services/jobs.service';
import type { RootState } from '@/store';
import type { Category, Job } from '@/types';

export default function JobDetailClient({
  jobId,
  initialJob,
  fetchedAt,
}: {
  jobId: string;
  initialJob: Job | null;
  fetchedAt?: number;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { lang, tr } = useLanguage();
  const { user, accessToken } = useSelector((state: RootState) => state.auth);
  const [hydratedAt] = useState(() => (initialJob ? fetchedAt || Date.now() : undefined));
  const [applyOpen, setApplyOpen] = useState(false);
  const [previewCvOpen, setPreviewCvOpen] = useState(false);
  const [cvMode, setCvMode] = useState<'profile' | 'upload'>('profile');
  const [uploadedCvKey, setUploadedCvKey] = useState<string>('');
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [showStickyBar, setShowStickyBar] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowStickyBar(window.scrollY > 340);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const { data: job } = useQuery({
    queryKey: ['job', jobId],
    queryFn: () => jobsService.getJobById(jobId),
    initialData: initialJob || undefined,
    initialDataUpdatedAt: hydratedAt,
    staleTime: 60_000,
  });

  const isCandidate = Boolean(accessToken && user?.role === 'candidate');

  const { data: likeState } = useQuery({
    queryKey: ['jobLiked', jobId],
    queryFn: () => applicationsService.checkLiked(jobId),
    enabled: isCandidate,
  });

  const { data: myCv } = useQuery({
    queryKey: ['myCv'],
    queryFn: () => cvService.getMyCv(),
    enabled: isCandidate && (applyOpen || previewCvOpen),
  });

  const relatedCategoryId =
    typeof job?.category === 'object' && job?.category !== null
      ? (job.category as Category)._id
      : typeof job?.category === 'string'
        ? job.category
        : undefined;

  const { data: relatedJobsData } = useQuery({
    queryKey: ['relatedJobs', jobId, relatedCategoryId],
    queryFn: () => jobsService.getJobs({ category: relatedCategoryId, limit: 6 }),
    enabled: Boolean(job),
    staleTime: 60_000,
  });

  const relatedJobs = (relatedJobsData?.items || [])
    .filter((item) => item._id !== jobId)
    .slice(0, 4);

  const toggleLikeMutation = useMutation({
    mutationFn: () =>
      likeState?.liked ? applicationsService.unlikeJob(jobId) : applicationsService.likeJob(jobId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['jobLiked', jobId] });
      queryClient.invalidateQueries({ queryKey: ['savedJobs'] });
      message.success(
        likeState?.liked
          ? tr('Đã bỏ lưu tin', 'Removed from saved')
          : tr('Đã lưu công việc yêu thích', 'Job saved'),
      );
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể thao tác', 'Action failed'))),
  });

  const applyMutation = useMutation({
    mutationFn: () => {
      if (cvMode === 'upload' && !uploadedCvKey) {
        return Promise.reject(
          new Error(tr('Vui lòng tải lên tệp CV (PDF, DOC, DOCX) trước khi nộp', 'Please upload a CV file first')),
        );
      }
      return applicationsService.apply({
        jobId,
        coverLetter: coverLetter.trim() || undefined,
        cvUrl: cvMode === 'upload' ? uploadedCvKey : undefined,
      });
    },
    onSuccess: () => {
      message.success(tr('Ứng tuyển thành công!', 'Application submitted!'));
      setApplyOpen(false);
      queryClient.invalidateQueries({ queryKey: ['myApplications'] });
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Ứng tuyển thất bại', 'Application failed'))),
  });

  if (!job) {
    return (
      <div className="container section">
        <Card>
          {tr('Không tìm thấy thông tin việc làm hoặc tin chưa được công khai.', 'Job posting not found or unavailable.')}
        </Card>
      </div>
    );
  }

  const companyObj = typeof job.company === 'object' && job.company !== null ? job.company : null;
  const categoryObj =
    typeof job.category === 'object' && job.category !== null ? (job.category as Category) : null;
  const companyName = companyObj?.name || job.companyName || tr('Doanh nghiệp tuyển dụng', 'Hiring Company');
  const companyLogo = companyObj?.logo || job.companyLogo;

  const deadlineDate = job.deadline ? new Date(job.deadline) : null;
  const daysLeft = deadlineDate
    ? Math.ceil((deadlineDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    : null;
  const isExpired = daysLeft !== null && daysLeft < 0;

  return (
    <div className="container section">
      <AnimatePresence>
        {showStickyBar && (
          <motion.div
            className="sticky-apply-bar"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.2 }}
          >
            <div className="container sticky-apply-bar__inner">
              <div className="sticky-apply-bar__info">
                <strong className="sticky-apply-bar__title">{job.title}</strong>
                <span className="sticky-apply-bar__meta">
                  {companyName} · {formatSalary(job.salaryMin, job.salaryMax, lang)}
                </span>
              </div>
              <Space size={8}>
                <Button
                  icon={
                    likeState?.liked ? (
                      <HeartFilled style={{ color: '#ef4444' }} />
                    ) : (
                      <HeartOutlined />
                    )
                  }
                  onClick={() => {
                    if (!isCandidate) return router.push('/login');
                    toggleLikeMutation.mutate();
                  }}
                >
                  {likeState?.liked ? tr('Đã lưu', 'Saved') : tr('Lưu', 'Save')}
                </Button>
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  disabled={isExpired}
                  onClick={() => {
                    if (!accessToken) return router.push('/login');
                    if (user?.role !== 'candidate') {
                      message.info(
                        tr('Chỉ tài khoản ứng viên mới có thể ứng tuyển', 'Only candidate accounts can apply'),
                      );
                      return;
                    }
                    setApplyOpen(true);
                  }}
                >
                  {isExpired ? tr('Đã hết hạn', 'Expired') : tr('Ứng tuyển ngay', 'Apply Now')}
                </Button>
              </Space>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Breadcrumb bar matching Hình 3.4 */}
      <div className="job-detail-topbar">
        <button
          type="button"
          className="job-detail-back"
          onClick={() => {
            if (typeof window !== 'undefined' && window.history.length > 1) {
              const sameOriginReferrer =
                !document.referrer || document.referrer.startsWith(window.location.origin);
              if (sameOriginReferrer) {
                router.back();
                return;
              }
            }
            router.push('/jobs');
          }}
        >
          <ArrowLeftOutlined /> {tr('Quay lại', 'Back')}
        </button>
        <div className="job-detail-crumb">
          <Link href="/jobs">{tr('Công việc', 'Jobs')}</Link>
          <span>›</span>
          <span>{tr('Chi tiết tin tuyển dụng', 'Job Details')}</span>
        </div>
      </div>

      {/* Header summary card */}
      <div className="job-detail-hero">
        <div className="job-detail-hero__main">
          <SmartAvatar src={companyLogo} name={companyName} className="job-detail-hero__logo" />
          <div>
            <h1 className="job-detail-hero__title">{job.title}</h1>
            <div className="job-detail-hero__meta">
              {companyObj ? (
                <Link href={`/companies/${companyObj._id}`} className="job-detail-hero__company">
                  <BankOutlined /> {companyName}
                </Link>
              ) : (
                <span className="job-detail-hero__company">
                  <BankOutlined /> {companyName}
                </span>
              )}
              {companyObj?.website && (
                <a href={companyObj.website} target="_blank" rel="noreferrer">
                  <GlobalOutlined /> {companyObj.website}
                </a>
              )}
              {job.location && (
                <span>
                  <EnvironmentOutlined /> {job.location}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="job-detail-hero__cta">
          <Space wrap>
            <Tooltip title={tr('Sao chép liên kết việc làm', 'Copy job link')}>
              <Button
                size="large"
                icon={<CopyOutlined />}
                onClick={() => {
                  navigator.clipboard.writeText(window.location.href);
                  message.success(tr('Đã sao chép liên kết tin tuyển dụng', 'Job link copied'));
                }}
              />
            </Tooltip>
            <Tooltip
              title={
                likeState?.liked
                  ? tr('Bỏ lưu tin', 'Unsave job')
                  : tr('Lưu công việc', 'Save job')
              }
            >
              <Button
                size="large"
                icon={
                  likeState?.liked ? (
                    <HeartFilled style={{ color: '#ef4444' }} />
                  ) : (
                    <HeartOutlined />
                  )
                }
                onClick={() => {
                  if (!isCandidate) return router.push('/login');
                  toggleLikeMutation.mutate();
                }}
              >
                {likeState?.liked ? tr('Đã lưu', 'Saved') : tr('Lưu tin', 'Save')}
              </Button>
            </Tooltip>
            <Button
              type="primary"
              size="large"
              icon={<SendOutlined />}
              disabled={isExpired}
              onClick={() => {
                if (!accessToken) return router.push('/login');
                if (user?.role !== 'candidate') {
                  message.info(
                    tr('Chỉ tài khoản ứng viên mới có thể ứng tuyển', 'Only candidate accounts can apply'),
                  );
                  return;
                }
                setApplyOpen(true);
              }}
            >
              {isExpired ? tr('Đã hết hạn', 'Expired') : tr('Ứng tuyển', 'Apply Now')}
            </Button>
          </Space>
          {deadlineDate && (
            <div className={`job-detail-hero__deadline${isExpired ? ' is-expired' : ''}`}>
              {tr('Hạn nộp:', 'Deadline:')}{' '}
              {deadlineDate.toLocaleDateString(lang === 'EN' ? 'en-US' : 'vi-VN')}
            </div>
          )}
        </div>
      </div>

      {/* 2-Column Body matching Hình 3.4 */}
      <div className="job-detail-grid">
        {/* Left: Detailed Sections */}
        <div className="job-detail-left">
          <div className="cv-card">
            {(categoryObj || (job.skills && job.skills.length > 0)) && (
              <div className="job-detail-section">
                <h3>{tr('Ngành nghề & Kỹ năng chuyên môn', 'Industry & Skills')}</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {categoryObj && (
                    <Tag color="processing">{localizeCategoryName(categoryObj.name, lang)}</Tag>
                  )}
                  {(job.skills || []).map((s) => (
                    <span key={s} className="skill-chip">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {job.description && (
              <div className="job-detail-section">
                <h3>{tr('Mô tả công việc', 'Job Description')}</h3>
                <p className="cv-prose">{job.description}</p>
              </div>
            )}

            {job.requirements && (
              <div className="job-detail-section">
                <h3>{tr('Yêu cầu ứng viên', 'Requirements')}</h3>
                <p className="cv-prose">{job.requirements}</p>
              </div>
            )}

            {job.benefits && (
              <div className="job-detail-section">
                <h3>{tr('Quyền lợi & Chế độ đãi ngộ', 'Benefits & Perks')}</h3>
                <p className="cv-prose">{job.benefits}</p>
              </div>
            )}

            {(companyObj?.address || job.location) && (
              <div className="job-detail-section">
                <h3>{tr('Địa chỉ làm việc', 'Work Location')}</h3>
                <p className="cv-prose">{companyObj?.address || job.location}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Job Overview Grid + Company Summary */}
        <aside className="job-detail-right">
          <div className="cv-card">
            <h3 style={{ margin: '0 0 16px', fontSize: 16 }}>
              {tr('Tổng quan công việc', 'Job Overview')}
            </h3>
            <div className="job-overview-grid">
              <div className="job-overview-stat">
                <EnvironmentOutlined className="job-overview-stat__icon" />
                <span className="job-overview-stat__label">{tr('Địa điểm', 'Location')}</span>
                <strong>{job.location || tr('Toàn quốc', 'Nationwide')}</strong>
              </div>
              <div className="job-overview-stat">
                <LaptopOutlined className="job-overview-stat__icon" />
                <span className="job-overview-stat__label">{tr('Hình thức', 'Work Mode')}</span>
                <strong>{getWorkModeLabel(job.workMode, lang)}</strong>
              </div>
              <div className="job-overview-stat">
                <TrophyOutlined className="job-overview-stat__icon" />
                <span className="job-overview-stat__label">{tr('Cấp bậc', 'Level')}</span>
                <strong>{getLevelLabel(job.level, lang)}</strong>
              </div>
              <div className="job-overview-stat">
                <CalendarOutlined className="job-overview-stat__icon" />
                <span className="job-overview-stat__label">{tr('Ngày đăng', 'Posted')}</span>
                <strong>
                  {job.createdAt
                    ? new Date(job.createdAt).toLocaleDateString(lang === 'EN' ? 'en-US' : 'vi-VN')
                    : tr('Mới đăng', 'Recent')}
                </strong>
              </div>
              <div className="job-overview-stat">
                <DollarCircleOutlined className="job-overview-stat__icon" />
                <span className="job-overview-stat__label">{tr('Mức lương', 'Salary')}</span>
                <strong>{formatSalary(job.salaryMin, job.salaryMax, lang)}</strong>
              </div>
              <div className="job-overview-stat">
                <BookOutlined className="job-overview-stat__icon" />
                <span className="job-overview-stat__label">{tr('Học vấn', 'Education')}</span>
                <strong>{job.education || tr('Không yêu cầu', 'Not required')}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 18 }}>
              <Tag color="blue" style={{ padding: '4px 10px', borderRadius: 6 }}>
                {tr('Trạng thái: Đang tuyển', 'Status: Hiring')}
              </Tag>
              {daysLeft !== null && (
                <Tag
                  color={daysLeft < 0 ? 'error' : daysLeft <= 7 ? 'warning' : 'magenta'}
                  icon={<ClockCircleOutlined />}
                  style={{ padding: '4px 10px', borderRadius: 6 }}
                >
                  {daysLeft < 0
                    ? tr('Đã hết hạn', 'Expired')
                    : tr(`${daysLeft} ngày còn lại`, `${daysLeft} days left`)}
                </Tag>
              )}
            </div>
          </div>

          {companyObj && (
            <div className="cv-card">
              <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 14 }}>
                <SmartAvatar
                  src={companyLogo}
                  name={companyName}
                  className="job-card__logo"
                  style={{ width: 48, height: 48, fontSize: 18 }}
                />
                <div style={{ minWidth: 0 }}>
                  <Link
                    href={`/companies/${companyObj._id}`}
                    style={{ fontWeight: 700, fontSize: 15, color: '#0f172a' }}
                  >
                    {companyName}
                  </Link>
                  {companyObj.industry && (
                    <div style={{ fontSize: 12.5, color: '#64748b' }}>{companyObj.industry}</div>
                  )}
                </div>
              </div>

              <dl className="cv-kv-list">
                {companyObj.size && (
                  <div className="cv-kv-row">
                    <dt>{tr('Quy mô nhân sự:', 'Company size:')}</dt>
                    <dd>{companyObj.size}</dd>
                  </div>
                )}
                {companyObj.address && (
                  <div className="cv-kv-row">
                    <dt>{tr('Địa chỉ:', 'Address:')}</dt>
                    <dd>{companyObj.address}</dd>
                  </div>
                )}
                {companyObj.website && (
                  <div className="cv-kv-row">
                    <dt>Website:</dt>
                    <dd>
                      <a
                        href={companyObj.website}
                        target="_blank"
                        rel="noreferrer"
                        className="cv-kv-link"
                        title={companyObj.website}
                      >
                        {companyObj.website.replace(/^https?:\/\//i, '')}
                      </a>
                    </dd>
                  </div>
                )}
              </dl>

              <Link href={`/companies/${companyObj._id}`} style={{ display: 'block', marginTop: 14 }}>
                <Button block>{tr('Xem trang công ty', 'View Company Page')}</Button>
              </Link>
            </div>
          )}
        </aside>
      </div>

      {/* Related Jobs */}
      {relatedJobs.length > 0 && (
        <Reveal className="related-jobs-section">
          <div className="section__head" style={{ marginTop: 40 }}>
            <div>
              <h2 className="section__title" style={{ fontSize: 22 }}>
                {tr('Việc làm tương tự dành cho bạn', 'Similar Jobs You Might Like')}
              </h2>
              <p className="section__subtitle">
                {tr('Các vị trí cùng nhóm chuyên môn đang mở tuyển', 'Open positions in a similar field')}
              </p>
            </div>
            <Link href="/jobs" className="section__link">
              {tr('Xem thêm việc làm', 'Browse more')}
            </Link>
          </div>
          <div className="job-grid">
            {relatedJobs.map((item) => (
              <JobCardItem key={item._id} job={item} />
            ))}
          </div>
        </Reveal>
      )}

      {/* Apply Modal matching Hình 3.5 */}
      <Modal
        title={tr('Ứng tuyển công việc', 'Apply for Job')}
        open={applyOpen}
        onCancel={() => setApplyOpen(false)}
        width={620}
        footer={null}
      >
        <div className="apply-modal">
          <div className="apply-modal__heading">
            <FilePdfOutlined style={{ color: '#2563eb' }} />
            <strong>{tr(`Chọn CV để ứng tuyển (${job.title})`, `Select CV to apply (${job.title})`)}</strong>
          </div>

          <Radio.Group
            value={cvMode}
            onChange={(e) => setCvMode(e.target.value)}
            style={{ width: '100%', display: 'grid', gap: 12 }}
          >
            <div className={`apply-cv-option${cvMode === 'profile' ? ' is-selected' : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Radio value="profile">
                  <strong>{tr('Hồ sơ từ Profile của tôi trên JobNet', 'My JobNet Profile CV')}</strong>
                </Radio>
                <Button
                  type="link"
                  size="small"
                  onClick={() => setPreviewCvOpen(true)}
                >
                  {tr('Xem trước', 'Preview')}
                </Button>
              </div>
              {myCv && (
                <p className="apply-cv-option__hint">
                  {tr('Hoàn thiện', 'Completeness')} {myCv.completeness}% ·{' '}
                  {myCv.profile.desiredTitle || myCv.profile.email}
                </p>
              )}
            </div>

            <div className={`apply-cv-option${cvMode === 'upload' ? ' is-selected' : ''}`}>
              <Radio value="upload">
                <strong>{tr('Tải lên hồ sơ ứng tuyển từ máy tính', 'Upload CV from device')}</strong>
              </Radio>
              <div style={{ marginTop: 10 }} onClick={() => setCvMode('upload')}>
                <Upload.Dragger
                  maxCount={1}
                  accept=".pdf,.doc,.docx"
                  showUploadList={false}
                  disabled={uploading}
                  beforeUpload={async (file) => {
                    try {
                      setCvMode('upload');
                      setUploading(true);
                      const res = await cvService.uploadFile(file, 'cv');
                      setUploadedCvKey(res.key);
                      setUploadedFileName(file.name);
                      message.success(tr('Đã tải tệp CV lên hệ thống', 'CV uploaded successfully'));
                    } catch (err) {
                      message.error(getErrorMessage(err, tr('Tải tệp thất bại', 'Upload failed')));
                    } finally {
                      setUploading(false);
                    }
                    return false;
                  }}
                >
                  <p className="ant-upload-drag-icon">
                    <InboxOutlined style={{ color: '#2563eb' }} />
                  </p>
                  <p style={{ margin: '4px 0', color: '#2563eb', fontWeight: 600 }}>
                    {uploading
                      ? tr('Đang tải tệp lên...', 'Uploading...')
                      : uploadedFileName
                        ? `${tr('Đã chọn:', 'Selected:')} ${uploadedFileName}`
                        : tr('Nhấn để thêm tệp hoặc kéo thả tệp tại đây', 'Click or drag & drop CV file here')}
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>
                    {tr(
                      'Định dạng hỗ trợ: DOC, DOCX, PDF · Kích thước tối đa: 5MB',
                      'Supported formats: DOC, DOCX, PDF · Max size: 5MB',
                    )}
                  </p>
                </Upload.Dragger>
              </div>
            </div>
          </Radio.Group>

          <Form layout="vertical" style={{ marginTop: 18 }} onFinish={() => applyMutation.mutate()}>
            <div style={{ marginBottom: 6 }}>
              <strong style={{ fontSize: 14 }}>{tr('Thư ứng tuyển', 'Cover Letter')}</strong>
              <p style={{ margin: '2px 0 8px', fontSize: 12.5, color: '#64748b' }}>
                {tr(
                  'Thư ứng tuyển ngắn gọn giúp bạn tạo ấn tượng chuyên nghiệp với nhà tuyển dụng.',
                  'A concise cover letter helps make a strong impression on the employer.',
                )}
              </p>
            </div>
            <Input.TextArea
              rows={4}
              maxLength={2000}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder={tr(
                'Kính gửi Quý Công ty, tôi rất quan tâm tới vị trí này vì kinh nghiệm của tôi phù hợp với...',
                'Dear Hiring Team, I am excited about this role because my experience aligns with...',
              )}
            />
            <div style={{ textAlign: 'right', fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
              {coverLetter.length} / 2000
            </div>

            <div className="apply-modal__footer">
              <Button size="large" onClick={() => setApplyOpen(false)}>
                {tr('Hủy', 'Cancel')}
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                size="large"
                loading={applyMutation.isPending}
                style={{ flex: 1 }}
              >
                {tr('Xác nhận ứng tuyển', 'Submit Application')}
              </Button>
            </div>
          </Form>
        </div>
      </Modal>

      {/* Quick CV Preview Modal */}
      <Modal
        title={tr('Xem trước Hồ sơ CV trực tuyến của bạn', 'Preview Your Online CV')}
        open={previewCvOpen}
        onCancel={() => setPreviewCvOpen(false)}
        width={880}
        footer={
          <Space>
            <Link href="/cv">
              <Button>{tr('Chỉnh sửa CV', 'Edit CV')}</Button>
            </Link>
            <Button type="primary" onClick={() => setPreviewCvOpen(false)}>
              {tr('Đóng', 'Close')}
            </Button>
          </Space>
        }
      >
        {myCv ? (
          <div className="cv-preview-frame">
            <CvPaperPreview cv={myCv} />
          </div>
        ) : (
          <p>{tr('Đang tải dữ liệu CV...', 'Loading CV data...')}</p>
        )}
      </Modal>
    </div>
  );
}
