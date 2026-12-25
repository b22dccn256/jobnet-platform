'use client';

import { useState } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  Dropdown,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Progress,
  Segmented,
  Select,
  Space,
  Tag,
  Tooltip,
  Upload,
  message,
} from 'antd';
import {
  BookOutlined,
  CameraOutlined,
  CheckCircleFilled,
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  DownOutlined,
  EditOutlined,
  EyeOutlined,
  FileTextOutlined,
  GlobalOutlined,
  HeartOutlined,
  PlusOutlined,
  ProjectOutlined,
  SafetyCertificateOutlined,
  SwapOutlined,
  TrophyOutlined,
  UploadOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import CvPaperPreview from '@/components/candidate/CvPaperPreview';
import RoleGuard from '@/components/common/RoleGuard';
import SmartAvatar from '@/components/common/SmartAvatar';
import { getErrorMessage } from '@/lib/error';
import {
  formatMonthYear,
  formatPeriod,
  formatSalary,
  getLevelLabel,
  resolveAssetUrl,
} from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { authService } from '@/services/auth.service';
import { cvService, type ParsedCvResponse, type ProfileSectionName } from '@/services/cv.service';
import type { CandidateCvData, CvTemplateType } from '@/types';

const SUB_TABS = [
  { id: 'sec-personal', vi: 'Thông tin cá nhân', en: 'Personal info' },
  { id: 'sec-education', vi: 'Đào tạo', en: 'Education' },
  { id: 'sec-experience', vi: 'Kinh nghiệm làm việc', en: 'Work experience' },
  { id: 'sec-projects', vi: 'Dự án', en: 'Projects' },
  { id: 'sec-skills', vi: 'Kỹ năng', en: 'Skills' },
  { id: 'sec-health', vi: 'Thông tin y tế', en: 'Health info' },
  { id: 'sec-other', vi: 'Thông tin khác', en: 'Other info' },
];

type ActiveModal =
  | null
  | { type: 'personal' }
  | { type: 'bio' }
  | { type: 'skills' }
  | { type: 'template' }
  | { type: 'education'; item?: CandidateCvData['educations'][number] }
  | { type: 'experience'; item?: CandidateCvData['workExperiences'][number] }
  | { type: 'project'; item?: CandidateCvData['projects'][number] }
  | { type: 'course'; item?: CandidateCvData['courses'][number] }
  | { type: 'language'; item?: CandidateCvData['languages'][number] }
  | { type: 'health'; item?: CandidateCvData['health'][number] }
  | { type: 'other'; item?: CandidateCvData['otherInfo'][number] };

const toDateInput = (val?: string) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

function CandidateCvContent() {
  const { lang, tr } = useLanguage();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('sec-personal');
  const [modal, setModal] = useState<ActiveModal>(null);
  const [previewTemplate, setPreviewTemplate] = useState<CvTemplateType>('modern');
  const [downloading, setDownloading] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [sendingVerify, setSendingVerify] = useState(false);
  const [parsingCv, setParsingCv] = useState(false);
  const [parsedPreview, setParsedPreview] = useState<ParsedCvResponse | null>(null);
  const [replaceOnImport, setReplaceOnImport] = useState(false);

  const { data: cv, isLoading } = useQuery({
    queryKey: ['myCv'],
    queryFn: () => cvService.getMyCv(),
  });

  const invalidateCv = () => {
    queryClient.invalidateQueries({ queryKey: ['myCv'] });
    queryClient.invalidateQueries({ queryKey: ['recommendedJobs'] });
  };

  const applyParsedCvMutation = useMutation({
    mutationFn: cvService.applyParsedCv,
    onSuccess: () => {
      invalidateCv();
      setParsedPreview(null);
      setReplaceOnImport(false);
      message.success(
        tr(
          'Đã cập nhật hồ sơ từ file CV! Hệ thống gợi ý 105 điểm sẽ tự động sử dụng dữ liệu mới này.',
          'Profile updated from CV file! The 105-point matching engine will now use this data.',
        ),
      );
    },
    onError: (err) =>
      message.error(getErrorMessage(err, tr('Không thể lưu dữ liệu CV đã bóc tách', 'Could not apply parsed CV'))),
  });

  const handleImportCvFile = async (file: File) => {
    setParsingCv(true);
    try {
      const res = await cvService.parseCvFile(file);
      setParsedPreview(res);
    } catch (err) {
      message.error(
        getErrorMessage(err, tr('Không thể bóc tách nội dung từ file CV', 'Could not parse CV file')),
      );
    } finally {
      setParsingCv(false);
    }
  };

  const settingsMutation = useMutation({
    mutationFn: cvService.updateSettings,
    onSuccess: () => {
      invalidateCv();
      message.success(tr('Đã cập nhật cài đặt hồ sơ CV', 'CV settings updated'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Cập nhật thất bại', 'Update failed'))),
  });

  const profileMutation = useMutation({
    mutationFn: cvService.updateProfile,
    onSuccess: () => {
      invalidateCv();
      message.success(tr('Đã lưu thông tin hồ sơ', 'Profile saved'));
      setModal(null);
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Cập nhật thất bại', 'Update failed'))),
  });

  const saveSectionMutation = useMutation({
    mutationFn: async ({
      section,
      id,
      payload,
    }: {
      section: ProfileSectionName;
      id?: string;
      payload: Record<string, unknown>;
    }) => {
      if (id) {
        return cvService.updateSectionItem(section, id, payload);
      }
      return cvService.createSectionItem(section, payload);
    },
    onSuccess: () => {
      invalidateCv();
      message.success(tr('Đã lưu mục hồ sơ', 'Section saved'));
      setModal(null);
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể lưu thông tin', 'Could not save item'))),
  });

  const deleteItemMutation = useMutation({
    mutationFn: ({ section, id }: { section: ProfileSectionName; id: string }) =>
      cvService.deleteSectionItem(section, id),
    onSuccess: () => {
      invalidateCv();
      message.success(tr('Đã xóa mục khỏi CV', 'Removed from CV'));
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể xóa mục này', 'Could not delete item'))),
  });

  if (isLoading || !cv) {
    return (
      <div className="container section">
        <div className="app-skeleton-head">
          <div className="app-skeleton app-skeleton--title" />
          <div className="app-skeleton app-skeleton--subtitle" />
        </div>
        <div className="app-skeleton-grid">
          {[1, 2, 3, 4].map((idx) => (
            <div key={idx} className="app-skeleton-card">
              <div className="app-skeleton app-skeleton--line" />
              <div className="app-skeleton app-skeleton--line app-skeleton--short" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const { profile } = cv;
  const displayName = profile.fullName || profile.email;
  const coverUrl = resolveAssetUrl(profile.coverImage);
  const healthItem = cv.health[0];
  const otherItem = cv.otherInfo[0];

  const scrollToSection = (id: string) => {
    setActiveTab(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleDownloadPdf = async (tpl?: CvTemplateType) => {
    try {
      setDownloading(true);
      const chosen = tpl || profile.cvTemplate || 'modern';
      await cvService.downloadPdfBlob(`/cv/me/pdf?template=${chosen}`);
      message.success(tr('Đã tải xuống file CV PDF', 'CV PDF downloaded'));
    } catch (err) {
      message.error(getErrorMessage(err, tr('Không thể xuất file PDF', 'Could not export PDF')));
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyShareLink = async () => {
    if (!profile.isCvPublic || !cv.shareUrl) {
      const updated = await settingsMutation.mutateAsync({ isCvPublic: true });
      if (updated.shareUrl) {
        await navigator.clipboard.writeText(updated.shareUrl);
        message.success(tr('Đã bật công khai & sao chép liên kết CV', 'Public CV enabled & link copied'));
      }
      return;
    }
    await navigator.clipboard.writeText(cv.shareUrl);
    message.success(tr('Đã sao chép liên kết chia sẻ CV', 'CV share link copied'));
  };

  return (
    <div className="cv-studio">
      {/* Sub-navigation bar modeled after Hình 3.2 */}
      <div className="cv-subnav">
        <div className="container cv-subnav__inner">
          {SUB_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`cv-subnav__pill${activeTab === tab.id ? ' is-active' : ''}`}
              onClick={() => scrollToSection(tab.id)}
            >
              {tr(tab.vi, tab.en)}
            </button>
          ))}
        </div>
      </div>

      <div className="container cv-studio__body">
        {/* Hero Cover Banner + Avatar + Actions */}
        <div
          className="cv-hero"
          style={
            coverUrl
              ? {
                  backgroundImage: `linear-gradient(115deg, rgba(15, 23, 42, 0.84) 10%, rgba(30, 58, 138, 0.68) 55%, rgba(15, 23, 42, 0.78) 100%), url("${coverUrl}")`,
                }
              : undefined
          }
        >
          <Upload
            maxCount={1}
            showUploadList={false}
            beforeUpload={async (file) => {
              try {
                setUploadingCover(true);
                const res = await cvService.uploadFile(file, 'avatar');
                await profileMutation.mutateAsync({ coverImage: res.key });
              } catch (err) {
                message.error(getErrorMessage(err, tr('Tải ảnh bìa thất bại', 'Cover upload failed')));
              } finally {
                setUploadingCover(false);
              }
              return false;
            }}
          >
            <Tooltip title={tr('Đổi ảnh bìa hồ sơ', 'Change cover image')}>
              <button
                type="button"
                className="cv-hero__cover-btn"
                aria-label={tr('Đổi ảnh bìa', 'Change cover')}
                disabled={uploadingCover}
              >
                <CameraOutlined />
              </button>
            </Tooltip>
          </Upload>

          <div className="cv-hero__content">
            <div className="cv-hero__left">
              <div className="cv-hero__avatar-box">
                <SmartAvatar
                  src={profile.avatar}
                  name={displayName}
                  className="cv-hero__avatar"
                />
                <Upload
                  maxCount={1}
                  showUploadList={false}
                  beforeUpload={async (file) => {
                    try {
                      setUploadingAvatar(true);
                      const res = await cvService.uploadFile(file, 'avatar');
                      await profileMutation.mutateAsync({ avatar: res.key });
                    } catch (err) {
                      message.error(getErrorMessage(err, tr('Tải ảnh đại diện thất bại', 'Avatar upload failed')));
                    } finally {
                      setUploadingAvatar(false);
                    }
                    return false;
                  }}
                >
                  <Tooltip title={tr('Đổi ảnh đại diện', 'Change avatar')}>
                    <button
                      type="button"
                      className="cv-hero__avatar-cam"
                      aria-label={tr('Đổi ảnh đại diện', 'Change avatar')}
                      disabled={uploadingAvatar}
                    >
                      <CameraOutlined />
                    </button>
                  </Tooltip>
                </Upload>
              </div>

              <div className="cv-hero__info">
                <h1 className="cv-hero__name">{displayName}</h1>
                <button
                  type="button"
                  className="cv-hero__headline"
                  onClick={() => setModal({ type: 'personal' })}
                >
                  <EditOutlined />
                  <span>{profile.desiredTitle || tr('Cập nhật vị trí ứng tuyển mong muốn', 'Add desired job title')}</span>
                </button>

                <div className="cv-hero__status-row">
                  <Dropdown
                    trigger={['click']}
                    menu={{
                      items: [
                        {
                          key: 'public',
                          label: tr('Đang tìm việc · Công khai CV', 'Open to work · Public CV'),
                          onClick: () => settingsMutation.mutate({ isCvPublic: true }),
                        },
                        {
                          key: 'private',
                          label: tr('Chế độ riêng tư · Ẩn link CV', 'Private mode · Hide CV link'),
                          onClick: () => settingsMutation.mutate({ isCvPublic: false }),
                        },
                      ],
                    }}
                  >
                    <button type="button" className="cv-hero__status-pill">
                      <span>
                        {profile.isCvPublic
                          ? tr('Đang bật tìm việc (Công khai)', 'Open to work (Public)')
                          : tr('Trạng thái: Riêng tư', 'Status: Private')}
                      </span>
                      <DownOutlined style={{ fontSize: 11 }} />
                    </button>
                  </Dropdown>

                  <span className="cv-hero__completeness-chip">
                    {tr('Hoàn thiện', 'Completeness')} {cv.completeness}%
                  </span>
                </div>
              </div>
            </div>

            <div className="cv-hero__actions">
              <Upload
                accept=".pdf,.docx,.txt,.md"
                showUploadList={false}
                disabled={parsingCv}
                beforeUpload={(file) => {
                  void handleImportCvFile(file as unknown as File);
                  return false;
                }}
              >
                <Button
                  icon={<UploadOutlined />}
                  loading={parsingCv}
                  className="cv-hero__ghost-btn"
                  style={{ height: 'auto' }}
                >
                  {tr('Import file CV', 'Import CV file')}
                </Button>
              </Upload>
              <button type="button" className="cv-hero__ghost-btn" onClick={handleCopyShareLink}>
                <CopyOutlined /> {tr('Sao chép liên kết', 'Copy link')}
              </button>
              <button
                type="button"
                className="cv-hero__ghost-btn"
                onClick={() => {
                  setPreviewTemplate(profile.cvTemplate || 'modern');
                  setModal({ type: 'template' });
                }}
              >
                <SwapOutlined /> {tr('Đổi mẫu CV', 'Switch template')}
              </button>
              <Button
                type="primary"
                size="large"
                icon={<DownloadOutlined />}
                loading={downloading}
                onClick={() => handleDownloadPdf()}
                className="cv-hero__download-btn"
              >
                {tr('Tải xuống CV', 'Download CV')}
              </Button>
            </div>
          </div>
        </div>

        {/* Two-column profile body matching Hình 3.2 */}
        <div className="cv-grid">
          {/* LEFT COLUMN */}
          <div className="cv-grid__left">
            {/* Personal info card */}
            <section id="sec-personal" className="cv-card">
              <div className="cv-card__head">
                <h2 className="cv-card__title">{tr('Thông tin cá nhân', 'Personal information')}</h2>
                <button
                  type="button"
                  className="cv-card__icon-btn"
                  onClick={() => setModal({ type: 'personal' })}
                  aria-label={tr('Chỉnh sửa thông tin cá nhân', 'Edit personal info')}
                >
                  <EditOutlined />
                </button>
              </div>

              <div className="cv-progress-box">
                <div className="cv-progress-box__top">
                  <span>{tr('Độ hoàn thiện hồ sơ', 'Profile completeness')}</span>
                  <strong>{cv.completeness}%</strong>
                </div>
                <Progress percent={cv.completeness} showInfo={false} strokeColor="#2563eb" size="small" />
              </div>

              <dl className="cv-kv-list">
                <div className="cv-kv-row">
                  <dt>{tr('Giới tính:', 'Gender:')}</dt>
                  <dd>
                    {profile.gender || tr('Chưa cập nhật', 'Not updated')}{' '}
                    {profile.gender && <SafetyCertificateOutlined className="cv-verified-icon" />}
                  </dd>
                </div>
                <div className="cv-kv-row">
                  <dt>{tr('Ngày sinh:', 'Date of birth:')}</dt>
                  <dd>
                    {profile.dateOfBirth || tr('Chưa cập nhật', 'Not updated')}{' '}
                    {profile.dateOfBirth && <SafetyCertificateOutlined className="cv-verified-icon" />}
                  </dd>
                </div>
                <div className="cv-kv-row">
                  <dt>{tr('Số điện thoại:', 'Phone:')}</dt>
                  <dd>
                    {profile.phone || tr('Chưa cập nhật', 'Not updated')}{' '}
                    {profile.phone && <SafetyCertificateOutlined className="cv-verified-icon" />}
                  </dd>
                </div>
                <div className="cv-kv-row">
                  <dt>Email:</dt>
                  <dd>
                    {profile.email}{' '}
                    {profile.isVerified ? (
                      <CheckCircleFilled className="cv-verified-icon" />
                    ) : (
                      <Button
                        type="link"
                        size="small"
                        loading={sendingVerify}
                        style={{ padding: '0 4px', height: 'auto', fontSize: 12 }}
                        onClick={async () => {
                          try {
                            setSendingVerify(true);
                            const res = await authService.sendVerification();
                            message.success(
                              res.data?.alreadyVerified
                                ? tr('Email đã được xác thực', 'Email already verified')
                                : tr(
                                    'Đã gửi liên kết xác thực tới email của bạn',
                                    'Verification link sent to your email',
                                  ),
                            );
                            if (res.data?.alreadyVerified) invalidateCv();
                          } catch (err) {
                            message.error(
                              getErrorMessage(
                                err,
                                tr('Không thể gửi email xác thực', 'Could not send verification email'),
                              ),
                            );
                          } finally {
                            setSendingVerify(false);
                          }
                        }}
                      >
                        {tr('Xác thực email', 'Verify email')}
                      </Button>
                    )}
                  </dd>
                </div>
                <div className="cv-kv-row">
                  <dt>{tr('Quốc gia:', 'Nationality:')}</dt>
                  <dd>
                    {profile.nationality || tr('Việt Nam', 'Vietnam')}{' '}
                    <SafetyCertificateOutlined className="cv-verified-icon" />
                  </dd>
                </div>
                <div className="cv-kv-row">
                  <dt>{tr('Tỉnh/thành phố:', 'City / Province:')}</dt>
                  <dd>
                    {profile.desiredLocation || profile.address || tr('Chưa cập nhật', 'Not updated')}{' '}
                    {(profile.desiredLocation || profile.address) && (
                      <SafetyCertificateOutlined className="cv-verified-icon" />
                    )}
                  </dd>
                </div>
                <div className="cv-kv-row">
                  <dt>{tr('Cấp bậc:', 'Level:')}</dt>
                  <dd>
                    {profile.desiredLevel
                      ? getLevelLabel(profile.desiredLevel, lang)
                      : tr('Chưa cập nhật', 'Not updated')}
                  </dd>
                </div>
                <div className="cv-kv-row">
                  <dt>{tr('Lương kỳ vọng:', 'Expected salary:')}</dt>
                  <dd>
                    {profile.desiredSalaryMin
                      ? formatSalary(profile.desiredSalaryMin, undefined, lang)
                      : tr('Thỏa thuận', 'Negotiable')}
                  </dd>
                </div>
                {profile.website && (
                  <div className="cv-kv-row">
                    <dt>{tr('Liên kết:', 'Website:')}</dt>
                    <dd>
                      <a href={profile.website} target="_blank" rel="noreferrer">
                        <GlobalOutlined /> Portfolio / GitHub
                      </a>
                    </dd>
                  </div>
                )}
              </dl>
            </section>

            {/* Skills & Languages */}
            <section id="sec-skills" className="cv-card">
              <div className="cv-card__head">
                <h2 className="cv-card__title">{tr('Kỹ năng & Ngoại ngữ', 'Skills & Languages')}</h2>
                <Space size={4}>
                  <Tooltip title={tr('Thêm ngoại ngữ', 'Add language')}>
                    <button
                      type="button"
                      className="cv-card__icon-btn"
                      onClick={() => setModal({ type: 'language' })}
                    >
                      <PlusOutlined />
                    </button>
                  </Tooltip>
                  <Tooltip title={tr('Cập nhật kỹ năng chuyên môn', 'Edit skills')}>
                    <button
                      type="button"
                      className="cv-card__icon-btn"
                      onClick={() => setModal({ type: 'skills' })}
                    >
                      <EditOutlined />
                    </button>
                  </Tooltip>
                </Space>
              </div>

              {profile.skills && profile.skills.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                  {profile.skills.map((skill) => (
                    <span key={skill} className="skill-chip">
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="cv-card__empty-hint">
                  {tr(
                    'Thêm kỹ năng chuyên môn để hệ thống chấm điểm gợi ý việc làm chính xác hơn.',
                    'Add technical skills so the matching engine scores jobs more accurately.',
                  )}
                </p>
              )}

              {cv.languages.length > 0 && (
                <div className="cv-sublist">
                  <div className="cv-sublist__label">{tr('Trình độ ngoại ngữ', 'Languages')}</div>
                  {cv.languages.map((languageItem) => (
                    <div key={languageItem._id} className="cv-mini-item">
                      <div>
                        <strong>{languageItem.name}</strong>
                        {languageItem.level && (
                          <span className="cv-mini-item__muted"> · {languageItem.level}</span>
                        )}
                      </div>
                      <Space size={4}>
                        <button
                          type="button"
                          className="cv-card__icon-btn"
                          onClick={() => setModal({ type: 'language', item: languageItem })}
                        >
                          <EditOutlined />
                        </button>
                        <Popconfirm
                          title={tr('Xóa ngoại ngữ này?', 'Remove this language?')}
                          onConfirm={() =>
                            deleteItemMutation.mutate({ section: 'languages', id: languageItem._id! })
                          }
                        >
                          <button type="button" className="cv-card__icon-btn is-danger">
                            <DeleteOutlined />
                          </button>
                        </Popconfirm>
                      </Space>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Health card */}
            <section id="sec-health" className="cv-card">
              <div className="cv-card__head">
                <h2 className="cv-card__title">{tr('Thông tin y tế', 'Health information')}</h2>
                <button
                  type="button"
                  className="cv-card__icon-btn"
                  onClick={() => setModal({ type: 'health', item: healthItem })}
                  aria-label={tr('Cập nhật thông tin sức khỏe', 'Update health info')}
                >
                  {healthItem ? <EditOutlined /> : <PlusOutlined />}
                </button>
              </div>
              {healthItem ? (
                <dl className="cv-kv-list">
                  <div className="cv-kv-row">
                    <dt>{tr('Chiều cao:', 'Height:')}</dt>
                    <dd>{healthItem.height ? `${healthItem.height} cm` : '–'}</dd>
                  </div>
                  <div className="cv-kv-row">
                    <dt>{tr('Cân nặng:', 'Weight:')}</dt>
                    <dd>{healthItem.weight ? `${healthItem.weight} kg` : '–'}</dd>
                  </div>
                  <div className="cv-kv-row">
                    <dt>{tr('Tình trạng:', 'Status:')}</dt>
                    <dd>{healthItem.note || tr('Sức khỏe tốt', 'Good health')}</dd>
                  </div>
                </dl>
              ) : (
                <p className="cv-card__empty-hint">
                  <HeartOutlined />{' '}
                  {tr(
                    'Chưa cập nhật thông tin chiều cao, cân nặng và sức khỏe.',
                    'Height, weight, and health status not updated yet.',
                  )}
                </p>
              )}
            </section>

            {/* Other info card matching Hình 3.2 */}
            <section id="sec-other" className="cv-card">
              <div className="cv-card__head">
                <h2 className="cv-card__title">{tr('Thông tin khác', 'Other information')}</h2>
                <button
                  type="button"
                  className="cv-card__icon-btn"
                  onClick={() => setModal({ type: 'other', item: otherItem })}
                  aria-label={tr('Cập nhật thông tin khác', 'Update other info')}
                >
                  {otherItem ? <EditOutlined /> : <PlusOutlined />}
                </button>
              </div>

              {otherItem ? (
                <div className="cv-other-content">
                  {otherItem.religion && (
                    <p className="cv-other-line">
                      <strong>{tr('Tôn giáo:', 'Religion:')}</strong> {otherItem.religion}
                    </p>
                  )}
                  {otherItem.hometown && (
                    <p className="cv-other-line">
                      <strong>{tr('Quê quán:', 'Hometown:')}</strong> {otherItem.hometown}
                    </p>
                  )}
                  {otherItem.emergencyContact && (
                    <p className="cv-other-line">
                      <strong>{tr('Thông tin người liên hệ:', 'Emergency contact:')}</strong>{' '}
                      {otherItem.emergencyContact}
                    </p>
                  )}
                  {otherItem.content && <p className="cv-prose">{otherItem.content}</p>}
                </div>
              ) : (
                <p className="cv-card__empty-hint">
                  {tr(
                    'Bổ sung quê quán, người liên hệ, hoạt động tình nguyện hoặc mục tiêu nghề nghiệp.',
                    'Add hometown, emergency contact, volunteer activities, or career goals.',
                  )}
                </p>
              )}
            </section>
          </div>

          {/* RIGHT COLUMN */}
          <div className="cv-grid__right">
            {/* Bio / Summary */}
            <section className="cv-card">
              <div className="cv-card__head">
                <h2 className="cv-card__title">{tr('Giới thiệu bản thân', 'About me')}</h2>
                <button
                  type="button"
                  className="cv-card__icon-btn"
                  onClick={() => setModal({ type: 'bio' })}
                  aria-label={tr('Chỉnh sửa giới thiệu bản thân', 'Edit summary')}
                >
                  <EditOutlined />
                </button>
              </div>
              {profile.bio ? (
                <p className="cv-prose">{profile.bio}</p>
              ) : (
                <p className="cv-card__empty-hint">
                  {tr(
                    'Tóm tắt thế mạnh, số năm kinh nghiệm và mục tiêu nghề nghiệp của bạn.',
                    'Summarize your strengths, years of experience, and career goals.',
                  )}
                </p>
              )}
            </section>

            {/* Courses / Certificates */}
            <section className="cv-card">
              <div className="cv-card__head">
                <h2 className="cv-card__title">{tr('Khóa học / Chứng chỉ', 'Courses / Certificates')}</h2>
                <button
                  type="button"
                  className="cv-card__icon-btn"
                  onClick={() => setModal({ type: 'course' })}
                  aria-label={tr('Thêm khóa học hoặc chứng chỉ', 'Add course or certificate')}
                >
                  <PlusOutlined />
                </button>
              </div>

              {cv.courses.length > 0 ? (
                <div className="cv-entry-list">
                  {cv.courses.map((c) => (
                    <div key={c._id} className="cv-entry">
                      <div className="cv-entry__body">
                        <div className="cv-entry__title-row">
                          <TrophyOutlined className="cv-entry__badge-icon" />
                          <strong>{c.name}</strong>
                        </div>
                        {(c.organization || c.date) && (
                          <p className="cv-entry__meta">
                            {c.organization && (
                              <span>
                                <strong>{tr('Tổ chức:', 'Issuer:')}</strong> {c.organization}
                              </span>
                            )}
                            {c.date && (
                              <span>
                                <strong>{tr('Thời gian:', 'Date:')}</strong> {formatMonthYear(c.date)}
                              </span>
                            )}
                          </p>
                        )}
                        {c.description && (
                          <p className="cv-entry__desc">
                            <strong>{tr('Mô tả:', 'Description:')}</strong> {c.description}
                          </p>
                        )}
                      </div>
                      <Space size={4}>
                        <button
                          type="button"
                          className="cv-card__icon-btn"
                          onClick={() => setModal({ type: 'course', item: c })}
                        >
                          <EditOutlined />
                        </button>
                        <Popconfirm
                          title={tr('Xóa chứng chỉ này?', 'Delete this certificate?')}
                          onConfirm={() =>
                            deleteItemMutation.mutate({ section: 'courses', id: c._id! })
                          }
                        >
                          <button type="button" className="cv-card__icon-btn is-danger">
                            <DeleteOutlined />
                          </button>
                        </Popconfirm>
                      </Space>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={tr('Chưa có khóa học hoặc chứng chỉ', 'No courses or certificates yet')}
                />
              )}
            </section>

            {/* Education */}
            <section id="sec-education" className="cv-card">
              <div className="cv-card__head">
                <h2 className="cv-card__title">{tr('Đào tạo', 'Education')}</h2>
                <button
                  type="button"
                  className="cv-card__icon-btn"
                  onClick={() => setModal({ type: 'education' })}
                  aria-label={tr('Thêm quá trình đào tạo', 'Add education')}
                >
                  <PlusOutlined />
                </button>
              </div>

              {cv.educations.length > 0 ? (
                <div className="cv-entry-list">
                  {cv.educations.map((e) => (
                    <div key={e._id} className="cv-entry">
                      <div className="cv-entry__body">
                        <div className="cv-entry__title-row">
                          <BookOutlined className="cv-entry__badge-icon" />
                          <strong>{e.school}</strong>
                        </div>
                        {e.degree && (
                          <p className="cv-entry__line">
                            <strong>{tr('Bằng cấp:', 'Degree:')}</strong> {e.degree}
                          </p>
                        )}
                        {e.major && (
                          <p className="cv-entry__line">
                            <strong>{tr('Ngành học:', 'Major:')}</strong> {e.major}
                          </p>
                        )}
                        {(e.startDate || e.endDate) && (
                          <p className="cv-entry__period">
                            {formatPeriod(e.startDate, e.endDate, lang)}
                          </p>
                        )}
                        {e.description && (
                          <p className="cv-entry__desc">
                            <strong>{tr('Mô tả:', 'Description:')}</strong> {e.description}
                          </p>
                        )}
                      </div>
                      <Space size={4}>
                        <button
                          type="button"
                          className="cv-card__icon-btn"
                          onClick={() => setModal({ type: 'education', item: e })}
                        >
                          <EditOutlined />
                        </button>
                        <Popconfirm
                          title={tr('Xóa thông tin học vấn này?', 'Delete this education entry?')}
                          onConfirm={() =>
                            deleteItemMutation.mutate({ section: 'educations', id: e._id! })
                          }
                        >
                          <button type="button" className="cv-card__icon-btn is-danger">
                            <DeleteOutlined />
                          </button>
                        </Popconfirm>
                      </Space>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={tr('Chưa cập nhật thông tin đào tạo', 'No education added yet')}
                />
              )}
            </section>

            {/* Work Experience */}
            <section id="sec-experience" className="cv-card">
              <div className="cv-card__head">
                <h2 className="cv-card__title">{tr('Kinh nghiệm làm việc', 'Work experience')}</h2>
                <button
                  type="button"
                  className="cv-card__icon-btn"
                  onClick={() => setModal({ type: 'experience' })}
                  aria-label={tr('Thêm kinh nghiệm làm việc', 'Add work experience')}
                >
                  <PlusOutlined />
                </button>
              </div>

              {cv.workExperiences.length > 0 ? (
                <div className="cv-entry-list">
                  {cv.workExperiences.map((w) => (
                    <div key={w._id} className="cv-entry cv-entry--timeline">
                      <div className="cv-entry__body">
                        <div className="cv-entry__title-row">
                          <strong>{w.position}</strong>
                          <Tag color="blue" style={{ marginInlineStart: 6 }}>
                            {w.company}
                          </Tag>
                        </div>
                        {(w.startDate || w.endDate) && (
                          <p className="cv-entry__period">
                            {formatPeriod(w.startDate, w.endDate, lang)}
                          </p>
                        )}
                        {w.description && <p className="cv-prose">{w.description}</p>}
                      </div>
                      <Space size={4}>
                        <button
                          type="button"
                          className="cv-card__icon-btn"
                          onClick={() => setModal({ type: 'experience', item: w })}
                        >
                          <EditOutlined />
                        </button>
                        <Popconfirm
                          title={tr('Xóa kinh nghiệm làm việc này?', 'Delete this experience?')}
                          onConfirm={() =>
                            deleteItemMutation.mutate({
                              section: 'work-experiences',
                              id: w._id!,
                            })
                          }
                        >
                          <button type="button" className="cv-card__icon-btn is-danger">
                            <DeleteOutlined />
                          </button>
                        </Popconfirm>
                      </Space>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={tr('Chưa có kinh nghiệm làm việc', 'No work experience yet')}
                />
              )}
            </section>

            {/* Projects */}
            <section id="sec-projects" className="cv-card">
              <div className="cv-card__head">
                <h2 className="cv-card__title">{tr('Dự án', 'Projects')}</h2>
                <button
                  type="button"
                  className="cv-card__icon-btn"
                  onClick={() => setModal({ type: 'project' })}
                  aria-label={tr('Thêm dự án', 'Add project')}
                >
                  <PlusOutlined />
                </button>
              </div>

              {cv.projects.length > 0 ? (
                <div className="cv-entry-list">
                  {cv.projects.map((p) => (
                    <div key={p._id} className="cv-entry">
                      <div className="cv-entry__body">
                        <div className="cv-entry__title-row">
                          <ProjectOutlined className="cv-entry__badge-icon" />
                          <strong>{p.name}</strong>
                          {p.url && (
                            <a
                              href={p.url}
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontSize: 12, marginLeft: 8 }}
                            >
                              <EyeOutlined /> {tr('Xem dự án', 'View project')}
                            </a>
                          )}
                        </div>
                        {p.technologies && p.technologies.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '6px 0' }}>
                            {p.technologies.map((tech) => (
                              <span key={tech} className="skill-chip">
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}
                        {p.description && <p className="cv-prose">{p.description}</p>}
                      </div>
                      <Space size={4}>
                        <button
                          type="button"
                          className="cv-card__icon-btn"
                          onClick={() => setModal({ type: 'project', item: p })}
                        >
                          <EditOutlined />
                        </button>
                        <Popconfirm
                          title={tr('Xóa dự án này?', 'Delete this project?')}
                          onConfirm={() =>
                            deleteItemMutation.mutate({ section: 'projects', id: p._id! })
                          }
                        >
                          <button type="button" className="cv-card__icon-btn is-danger">
                            <DeleteOutlined />
                          </button>
                        </Popconfirm>
                      </Space>
                    </div>
                  ))}
                </div>
              ) : (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={tr('Chưa cập nhật dự án', 'No projects added yet')}
                />
              )}
            </section>
          </div>
        </div>
      </div>

      {/* ================= MODALS (theo Bảng 2.5 Kịch bản quản lý CV) ================= */}

      {/* 1. Personal Info Modal */}
      <Modal
        title={tr('Cập nhật thông tin cá nhân & định hướng nghề nghiệp', 'Update personal info & career goals')}
        open={modal?.type === 'personal'}
        onCancel={() => setModal(null)}
        footer={null}
        width={680}
        destroyOnHidden
      >
        <Form
          layout="vertical"
          initialValues={{
            fullName: profile.fullName,
            phone: profile.phone,
            gender: profile.gender || 'Nam',
            dateOfBirth: profile.dateOfBirth,
            nationality: profile.nationality || 'Việt Nam',
            desiredLocation: profile.desiredLocation,
            address: profile.address,
            website: profile.website,
            desiredTitle: profile.desiredTitle,
            desiredLevel: profile.desiredLevel,
            desiredSalaryMin: profile.desiredSalaryMin,
          }}
          onFinish={(values) => profileMutation.mutate(values)}
        >
          <div className="form-grid-2">
            <Form.Item
              name="fullName"
              label={tr('Họ và tên', 'Full name')}
              rules={[{ required: true, message: tr('Nhập họ tên', 'Enter full name') }]}
            >
              <Input placeholder={tr('Nguyễn Văn A', 'Nguyen Van A')} />
            </Form.Item>
            <Form.Item name="desiredTitle" label={tr('Vị trí ứng tuyển mong muốn', 'Desired job title')}>
              <Input placeholder={tr('VD: Fullstack Developer', 'e.g. Fullstack Developer')} />
            </Form.Item>
            <Form.Item name="gender" label={tr('Giới tính', 'Gender')}>
              <Select
                options={[
                  { value: 'Nam', label: tr('Nam', 'Male') },
                  { value: 'Nữ', label: tr('Nữ', 'Female') },
                  { value: 'Khác', label: tr('Khác', 'Other') },
                ]}
              />
            </Form.Item>
            <Form.Item name="dateOfBirth" label={tr('Ngày sinh', 'Date of birth')}>
              <Input placeholder={tr('VD: 07/02/1999', 'e.g. 07/02/1999')} />
            </Form.Item>
            <Form.Item name="phone" label={tr('Số điện thoại', 'Phone number')}>
              <Input placeholder="0936857622" />
            </Form.Item>
            <Form.Item name="nationality" label={tr('Quốc gia', 'Nationality')}>
              <Input placeholder={tr('Việt Nam', 'Vietnam')} />
            </Form.Item>
            <Form.Item name="desiredLocation" label={tr('Tỉnh / Thành phố làm việc', 'Preferred city')}>
              <Input placeholder={tr('Hà Nội, Hồ Chí Minh, Đà Nẵng...', 'Hanoi, Ho Chi Minh City, Da Nang...')} />
            </Form.Item>
            <Form.Item name="desiredLevel" label={tr('Cấp bậc hiện tại', 'Current level')}>
              <Select
                allowClear
                options={[
                  { value: 'intern', label: tr('Thực tập sinh (Intern)', 'Intern') },
                  { value: 'junior', label: 'Junior' },
                  { value: 'middle', label: 'Middle' },
                  { value: 'senior', label: 'Senior' },
                ]}
              />
            </Form.Item>
            <Form.Item name="desiredSalaryMin" label={tr('Mức lương mong muốn tối thiểu (VND)', 'Minimum expected salary (VND)')}>
              <InputNumber style={{ width: '100%' }} min={0} step={1000000} />
            </Form.Item>
            <Form.Item name="website" label="Website / GitHub / Portfolio">
              <Input placeholder="https://github.com/..." />
            </Form.Item>
          </div>
          <Form.Item name="address" label={tr('Địa chỉ chi tiết', 'Detailed address')}>
            <Input placeholder={tr('Số nhà, quận/huyện, tỉnh/thành phố', 'Street, district, city')} />
          </Form.Item>
          <div className="cv-modal-actions">
            <Button onClick={() => setModal(null)}>{tr('Hủy', 'Cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={profileMutation.isPending}>
              {tr('Lưu thông tin', 'Save info')}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 2. Bio Modal */}
      <Modal
        title={tr('Giới thiệu bản thân', 'About me')}
        open={modal?.type === 'bio'}
        onCancel={() => setModal(null)}
        footer={null}
        destroyOnHidden
      >
        <Form
          layout="vertical"
          initialValues={{ bio: profile.bio }}
          onFinish={(v) => profileMutation.mutate({ bio: v.bio })}
        >
          <Form.Item name="bio" label={tr('Tóm tắt kinh nghiệm & định hướng', 'Summary & career direction')}>
            <Input.TextArea
              rows={5}
              placeholder={tr(
                'Giới thiệu thế mạnh chuyên môn, công nghệ sử dụng và mục tiêu nghề nghiệp của bạn...',
                'Describe your strengths, tech stack, and career objectives...',
              )}
            />
          </Form.Item>
          <div className="cv-modal-actions">
            <Button onClick={() => setModal(null)}>{tr('Hủy', 'Cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={profileMutation.isPending}>
              {tr('Lưu giới thiệu', 'Save summary')}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 3. Skills Modal */}
      <Modal
        title={tr('Cập nhật kỹ năng chuyên môn', 'Update technical skills')}
        open={modal?.type === 'skills'}
        onCancel={() => setModal(null)}
        footer={null}
        destroyOnHidden
      >
        <Form
          layout="vertical"
          initialValues={{ skills: profile.skills || [] }}
          onFinish={(v) => profileMutation.mutate({ skills: v.skills || [] })}
        >
          <Form.Item
            name="skills"
            label={tr('Nhập kỹ năng và nhấn Enter (VD: React, TypeScript, NestJS, Docker)', 'Enter skills and press Enter (e.g. React, TypeScript, NestJS, Docker)')}
          >
            <Select
              mode="tags"
              tokenSeparators={[',']}
              placeholder={tr('Thêm các kỹ năng...', 'Add skills...')}
              options={[
                'TypeScript',
                'JavaScript',
                'React',
                'Next.js',
                'NestJS',
                'Node.js',
                'Python',
                'MongoDB',
                'PostgreSQL',
                'Docker',
                'Elasticsearch',
                'Figma',
              ].map((s) => ({ value: s, label: s }))}
            />
          </Form.Item>
          <div className="cv-modal-actions">
            <Button onClick={() => setModal(null)}>{tr('Hủy', 'Cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={profileMutation.isPending}>
              {tr('Lưu kỹ năng', 'Save skills')}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 4. Education Modal */}
      <Modal
        title={
          modal?.type === 'education' && modal.item
            ? tr('Chỉnh sửa đào tạo', 'Edit education')
            : tr('Thêm quá trình đào tạo', 'Add education')
        }
        open={modal?.type === 'education'}
        onCancel={() => setModal(null)}
        footer={null}
        destroyOnHidden
      >
        <Form
          layout="vertical"
          initialValues={
            modal?.type === 'education' && modal.item
              ? {
                  ...modal.item,
                  startDate: toDateInput(modal.item.startDate),
                  endDate: toDateInput(modal.item.endDate),
                }
              : {}
          }
          onFinish={(v) =>
            saveSectionMutation.mutate({
              section: 'educations',
              id: modal?.type === 'education' ? modal.item?._id : undefined,
              payload: {
                school: v.school,
                degree: v.degree || undefined,
                major: v.major || undefined,
                startDate: v.startDate || undefined,
                endDate: v.endDate || undefined,
                description: v.description || undefined,
              },
            })
          }
        >
          <Form.Item
            name="school"
            label={tr('Trường / Cơ sở đào tạo', 'School / Institution')}
            rules={[{ required: true, message: tr('Nhập tên trường', 'Enter school name') }]}
          >
            <Input placeholder={tr('VD: Học viện Công nghệ Bưu chính Viễn thông', 'e.g. Posts and Telecommunications Institute of Technology')} />
          </Form.Item>
          <div className="form-grid-2">
            <Form.Item name="degree" label={tr('Bằng cấp', 'Degree')}>
              <Input placeholder={tr('VD: Kỹ sư / Cử nhân / Thạc sĩ', 'e.g. Bachelor / Master')} />
            </Form.Item>
            <Form.Item name="major" label={tr('Ngành học', 'Major')}>
              <Input placeholder={tr('VD: Công nghệ thông tin', 'e.g. Computer Science')} />
            </Form.Item>
            <Form.Item name="startDate" label={tr('Từ ngày', 'Start date')}>
              <Input type="date" />
            </Form.Item>
            <Form.Item name="endDate" label={tr('Đến ngày', 'End date')}>
              <Input type="date" />
            </Form.Item>
          </div>
          <Form.Item name="description" label={tr('Mô tả (GPA, thành tích, đồ án...)', 'Description (GPA, achievements, thesis...)')}>
            <Input.TextArea rows={3} placeholder={tr('VD: GPA 3.4/4.0, nghiên cứu khoa học...', 'e.g. GPA 3.4/4.0, honors...')} />
          </Form.Item>
          <div className="cv-modal-actions">
            <Button onClick={() => setModal(null)}>{tr('Hủy', 'Cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={saveSectionMutation.isPending}>
              {tr('Lưu đào tạo', 'Save education')}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 5. Experience Modal */}
      <Modal
        title={
          modal?.type === 'experience' && modal.item
            ? tr('Chỉnh sửa kinh nghiệm làm việc', 'Edit work experience')
            : tr('Thêm kinh nghiệm làm việc', 'Add work experience')
        }
        open={modal?.type === 'experience'}
        onCancel={() => setModal(null)}
        footer={null}
        destroyOnHidden
      >
        <Form
          layout="vertical"
          initialValues={
            modal?.type === 'experience' && modal.item
              ? {
                  ...modal.item,
                  startDate: toDateInput(modal.item.startDate),
                  endDate: toDateInput(modal.item.endDate),
                }
              : {}
          }
          onFinish={(v) =>
            saveSectionMutation.mutate({
              section: 'work-experiences',
              id: modal?.type === 'experience' ? modal.item?._id : undefined,
              payload: {
                position: v.position,
                company: v.company,
                startDate: v.startDate || undefined,
                endDate: v.endDate || undefined,
                description: v.description || undefined,
              },
            })
          }
        >
          <div className="form-grid-2">
            <Form.Item
              name="position"
              label={tr('Vị trí đảm nhiệm', 'Role / Position')}
              rules={[{ required: true, message: tr('Nhập vị trí', 'Enter position') }]}
            >
              <Input placeholder={tr('VD: Backend NestJS Developer', 'e.g. Backend NestJS Developer')} />
            </Form.Item>
            <Form.Item
              name="company"
              label={tr('Tên công ty', 'Company name')}
              rules={[{ required: true, message: tr('Nhập tên công ty', 'Enter company name') }]}
            >
              <Input placeholder={tr('VD: Công ty Cổ phần FinTech Á Châu', 'e.g. Asia FinTech Corp')} />
            </Form.Item>
            <Form.Item name="startDate" label={tr('Ngày bắt đầu', 'Start date')}>
              <Input type="date" />
            </Form.Item>
            <Form.Item name="endDate" label={tr('Ngày kết thúc (để trống nếu đang làm)', 'End date (blank if current)')}>
              <Input type="date" />
            </Form.Item>
          </div>
          <Form.Item name="description" label={tr('Mô tả trách nhiệm & kết quả đạt được', 'Responsibilities & achievements')}>
            <Input.TextArea rows={4} placeholder={tr('Xây dựng RESTful API, tối ưu truy vấn MongoDB & Elasticsearch...', 'Built RESTful APIs, optimized MongoDB & Elasticsearch queries...')} />
          </Form.Item>
          <div className="cv-modal-actions">
            <Button onClick={() => setModal(null)}>{tr('Hủy', 'Cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={saveSectionMutation.isPending}>
              {tr('Lưu kinh nghiệm', 'Save experience')}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 6. Project Modal */}
      <Modal
        title={
          modal?.type === 'project' && modal.item
            ? tr('Chỉnh sửa dự án', 'Edit project')
            : tr('Thêm dự án cá nhân / thực tế', 'Add project')
        }
        open={modal?.type === 'project'}
        onCancel={() => setModal(null)}
        footer={null}
        destroyOnHidden
      >
        <Form
          layout="vertical"
          initialValues={
            modal?.type === 'project' && modal.item
              ? {
                  name: modal.item.name,
                  url: modal.item.url,
                  description: modal.item.description,
                  technologies: modal.item.technologies || [],
                }
              : { technologies: [] }
          }
          onFinish={(v) =>
            saveSectionMutation.mutate({
              section: 'projects',
              id: modal?.type === 'project' ? modal.item?._id : undefined,
              payload: {
                name: v.name,
                url: v.url || undefined,
                description: v.description || undefined,
                technologies: v.technologies || [],
              },
            })
          }
        >
          <div className="form-grid-2">
            <Form.Item
              name="name"
              label={tr('Tên dự án', 'Project name')}
              rules={[{ required: true, message: tr('Nhập tên dự án', 'Enter project name') }]}
            >
              <Input placeholder={tr('VD: Nền tảng tuyển dụng JobNet', 'e.g. JobNet Recruitment Platform')} />
            </Form.Item>
            <Form.Item name="url" label={tr('Liên kết Demo / GitHub', 'Demo / GitHub URL')}>
              <Input placeholder="https://github.com/..." />
            </Form.Item>
          </div>
          <Form.Item name="technologies" label={tr('Công nghệ sử dụng (nhấn Enter sau mỗi công nghệ)', 'Technologies used (press Enter after each)')}>
            <Select mode="tags" tokenSeparators={[',']} placeholder="Next.js, NestJS, MongoDB..." />
          </Form.Item>
          <Form.Item name="description" label={tr('Mô tả dự án & vai trò', 'Project description & role')}>
            <Input.TextArea rows={3} />
          </Form.Item>
          <div className="cv-modal-actions">
            <Button onClick={() => setModal(null)}>{tr('Hủy', 'Cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={saveSectionMutation.isPending}>
              {tr('Lưu dự án', 'Save project')}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 7. Course / Certificate Modal */}
      <Modal
        title={
          modal?.type === 'course' && modal.item
            ? tr('Chỉnh sửa khóa học / chứng chỉ', 'Edit course / certificate')
            : tr('Thêm khóa học / chứng chỉ', 'Add course / certificate')
        }
        open={modal?.type === 'course'}
        onCancel={() => setModal(null)}
        footer={null}
        destroyOnHidden
      >
        <Form
          layout="vertical"
          initialValues={
            modal?.type === 'course' && modal.item
              ? { ...modal.item, date: toDateInput(modal.item.date) }
              : {}
          }
          onFinish={(v) =>
            saveSectionMutation.mutate({
              section: 'courses',
              id: modal?.type === 'course' ? modal.item?._id : undefined,
              payload: {
                name: v.name,
                organization: v.organization || undefined,
                date: v.date || undefined,
                description: v.description || undefined,
              },
            })
          }
        >
          <Form.Item
            name="name"
            label={tr('Tên khóa học / Chứng chỉ', 'Course / Certificate name')}
            rules={[{ required: true, message: tr('Nhập tên khóa học', 'Enter course name') }]}
          >
            <Input placeholder={tr('VD: AWS Certified Cloud Practitioner / Khóa học ReactJS', 'e.g. AWS Certified Cloud Practitioner')} />
          </Form.Item>
          <div className="form-grid-2">
            <Form.Item name="organization" label={tr('Đơn vị cấp', 'Issuing organization')}>
              <Input placeholder="Amazon Web Services / Coursera" />
            </Form.Item>
            <Form.Item name="date" label={tr('Thời gian cấp', 'Issue date')}>
              <Input type="date" />
            </Form.Item>
          </div>
          <Form.Item name="description" label={tr('Mô tả ngắn', 'Short description')}>
            <Input.TextArea rows={2} placeholder={tr('Nội dung đạt được...', 'Key takeaways...')} />
          </Form.Item>
          <div className="cv-modal-actions">
            <Button onClick={() => setModal(null)}>{tr('Hủy', 'Cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={saveSectionMutation.isPending}>
              {tr('Lưu chứng chỉ', 'Save certificate')}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 8. Language Modal */}
      <Modal
        title={
          modal?.type === 'language' && modal.item
            ? tr('Chỉnh sửa ngoại ngữ', 'Edit language')
            : tr('Thêm ngoại ngữ', 'Add language')
        }
        open={modal?.type === 'language'}
        onCancel={() => setModal(null)}
        footer={null}
        destroyOnHidden
      >
        <Form
          layout="vertical"
          initialValues={modal?.type === 'language' && modal.item ? modal.item : {}}
          onFinish={(v) =>
            saveSectionMutation.mutate({
              section: 'languages',
              id: modal?.type === 'language' ? modal.item?._id : undefined,
              payload: { name: v.name, level: v.level || undefined },
            })
          }
        >
          <Form.Item
            name="name"
            label={tr('Ngoại ngữ', 'Language')}
            rules={[{ required: true, message: tr('Nhập tên ngoại ngữ', 'Enter language') }]}
          >
            <Input placeholder={tr('VD: Tiếng Anh / Tiếng Nhật', 'e.g. English / Japanese')} />
          </Form.Item>
          <Form.Item name="level" label={tr('Trình độ / Chứng chỉ', 'Proficiency / Certificate')}>
            <Input placeholder={tr('VD: IELTS 7.0 / TOEIC 800 / JLPT N3', 'e.g. IELTS 7.0 / TOEIC 800 / JLPT N3')} />
          </Form.Item>
          <div className="cv-modal-actions">
            <Button onClick={() => setModal(null)}>{tr('Hủy', 'Cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={saveSectionMutation.isPending}>
              {tr('Lưu ngoại ngữ', 'Save language')}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 9. Health Modal */}
      <Modal
        title={tr('Thông tin y tế / Sức khỏe', 'Health information')}
        open={modal?.type === 'health'}
        onCancel={() => setModal(null)}
        footer={null}
        destroyOnHidden
      >
        <Form
          layout="vertical"
          initialValues={modal?.type === 'health' && modal.item ? modal.item : {}}
          onFinish={(v) =>
            saveSectionMutation.mutate({
              section: 'health',
              id: modal?.type === 'health' ? modal.item?._id : undefined,
              payload: {
                height: v.height || undefined,
                weight: v.weight || undefined,
                note: v.note || undefined,
              },
            })
          }
        >
          <div className="form-grid-2">
            <Form.Item name="height" label={tr('Chiều cao (cm)', 'Height (cm)')}>
              <InputNumber min={50} max={250} style={{ width: '100%' }} placeholder="172" />
            </Form.Item>
            <Form.Item name="weight" label={tr('Cân nặng (kg)', 'Weight (kg)')}>
              <InputNumber min={20} max={250} style={{ width: '100%' }} placeholder="65" />
            </Form.Item>
          </div>
          <Form.Item name="note" label={tr('Ghi chú tình trạng sức khỏe', 'Health notes')}>
            <Input.TextArea rows={2} placeholder={tr('Sức khỏe tốt, sẵn sàng đi công tác...', 'Good health, available for travel...')} />
          </Form.Item>
          <div className="cv-modal-actions">
            <Button onClick={() => setModal(null)}>{tr('Hủy', 'Cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={saveSectionMutation.isPending}>
              {tr('Lưu thông tin y tế', 'Save health info')}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 10. Other Info Modal */}
      <Modal
        title={tr('Thông tin khác & Người liên hệ', 'Other info & Emergency contact')}
        open={modal?.type === 'other'}
        onCancel={() => setModal(null)}
        footer={null}
        destroyOnHidden
      >
        <Form
          layout="vertical"
          initialValues={modal?.type === 'other' && modal.item ? modal.item : { religion: tr('Không', 'None') }}
          onFinish={(v) =>
            saveSectionMutation.mutate({
              section: 'other-info',
              id: modal?.type === 'other' ? modal.item?._id : undefined,
              payload: {
                religion: v.religion || undefined,
                hometown: v.hometown || undefined,
                emergencyContact: v.emergencyContact || undefined,
                content:
                  v.content ||
                  tr(
                    'Sẵn sàng học hỏi và thích nghi nhanh với môi trường làm việc mới.',
                    'Eager to learn and adapt quickly to new working environments.',
                  ),
              },
            })
          }
        >
          <div className="form-grid-2">
            <Form.Item name="religion" label={tr('Tôn giáo', 'Religion')}>
              <Input placeholder={tr('Không', 'None')} />
            </Form.Item>
            <Form.Item name="hometown" label={tr('Quê quán', 'Hometown')}>
              <Input placeholder={tr('VD: Hải Phòng / Nam Định', 'e.g. Hai Phong / Nam Dinh')} />
            </Form.Item>
          </div>
          <Form.Item name="emergencyContact" label={tr('Thông tin người liên hệ', 'Emergency contact')}>
            <Input placeholder={tr('SĐT hoặc họ tên người liên hệ khi cần', 'Contact phone or name')} />
          </Form.Item>
          <Form.Item
            name="content"
            label={tr('Mục tiêu nghề nghiệp / Hoạt động tình nguyện / Ghi chú thêm', 'Career goals / Volunteering / Notes')}
            rules={[{ required: true, message: tr('Vui lòng nhập nội dung mô tả', 'Please enter details') }]}
          >
            <Input.TextArea rows={4} />
          </Form.Item>
          <div className="cv-modal-actions">
            <Button onClick={() => setModal(null)}>{tr('Hủy', 'Cancel')}</Button>
            <Button type="primary" htmlType="submit" loading={saveSectionMutation.isPending}>
              {tr('Lưu thông tin khác', 'Save other info')}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* 11. Live CV Template Switcher & A4 Preview Modal */}
      <Modal
        title={tr('Chọn mẫu & Xem trước bản in CV (A4)', 'Choose template & Preview CV (A4)')}
        open={modal?.type === 'template'}
        onCancel={() => setModal(null)}
        width={920}
        footer={
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <Segmented<CvTemplateType>
              value={previewTemplate}
              onChange={(val) => setPreviewTemplate(val)}
              options={[
                { value: 'modern', label: tr('Hiện đại (2 cột Executive)', 'Modern (2-col Executive)') },
                { value: 'classic', label: tr('Cổ điển (Editorial Serif)', 'Classic (Editorial Serif)') },
                { value: 'minimal', label: tr('Tối giản (Swiss Clean)', 'Minimal (Swiss Clean)') },
              ]}
            />
            <Space>
              <Button
                onClick={() => {
                  settingsMutation.mutate({ cvTemplate: previewTemplate });
                  setModal(null);
                }}
              >
                {tr('Đặt làm mẫu mặc định', 'Set as default template')}
              </Button>
              <Button
                type="primary"
                icon={<DownloadOutlined />}
                loading={downloading}
                onClick={() => handleDownloadPdf(previewTemplate)}
              >
                {tr('Tải PDF mẫu này', 'Download this PDF')}
              </Button>
            </Space>
          </div>
        }
      >
        <div className="cv-preview-frame">
          <CvPaperPreview cv={cv} template={previewTemplate} />
        </div>
      </Modal>

      <Modal
        open={Boolean(parsedPreview)}
        onCancel={() => {
          setParsedPreview(null);
          setReplaceOnImport(false);
        }}
        width={680}
        title={
          <Space>
            <FileTextOutlined style={{ color: '#2563eb' }} />
            <span>
              {tr('Xem trước dữ liệu bóc tách từ file CV', 'Preview extracted CV data')}
            </span>
          </Space>
        }
        okText={tr('Xác nhận lưu vào hồ sơ', 'Save to profile')}
        cancelText={tr('Hủy', 'Cancel')}
        confirmLoading={applyParsedCvMutation.isPending}
        onOk={() => {
          if (!parsedPreview) return;
          applyParsedCvMutation.mutate({
            parsed: parsedPreview.parsed,
            replaceExisting: replaceOnImport,
          });
        }}
      >
        {parsedPreview && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Alert
              type={parsedPreview.mode === 'llm' ? 'success' : 'info'}
              showIcon
              message={
                parsedPreview.mode === 'llm'
                  ? tr(
                      `Đã bóc tách "${parsedPreview.filename}" bằng AI. Kiểm tra nhanh trước khi lưu để hệ thống chấm điểm 105đ chính xác hơn.`,
                      `Parsed "${parsedPreview.filename}" with AI. Review below before saving to improve 105-point matching.`,
                    )
                  : tr(
                      `Đã đọc "${parsedPreview.filename}" (chế độ cơ bản). Bạn có thể bổ sung thêm sau khi lưu.`,
                      `Read "${parsedPreview.filename}" (basic mode). You can edit details after saving.`,
                    )
              }
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 13 }}>
              <div>
                <strong>{tr('Họ tên:', 'Name:')}</strong> {parsedPreview.parsed.fullName || '—'}
              </div>
              <div>
                <strong>{tr('SĐT:', 'Phone:')}</strong> {parsedPreview.parsed.phone || '—'}
              </div>
              <div>
                <strong>{tr('Vị trí mong muốn:', 'Desired title:')}</strong>{' '}
                {parsedPreview.parsed.desiredTitle || '—'}
              </div>
              <div>
                <strong>{tr('Cấp bậc / Khu vực:', 'Level / Location:')}</strong>{' '}
                {[parsedPreview.parsed.desiredLevel, parsedPreview.parsed.desiredLocation]
                  .filter(Boolean)
                  .join(' · ') || '—'}
              </div>
            </div>

            {parsedPreview.parsed.skills && parsedPreview.parsed.skills.length > 0 && (
              <div>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>
                  {tr('Kỹ năng', 'Skills')} ({parsedPreview.parsed.skills.length})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {parsedPreview.parsed.skills.map((sk) => (
                    <Tag key={sk} color="blue">
                      {sk}
                    </Tag>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <Tag color="geekblue">
                {tr('Kinh nghiệm:', 'Experiences:')} {parsedPreview.parsed.workExperiences?.length || 0}
              </Tag>
              <Tag color="purple">
                {tr('Học vấn:', 'Education:')} {parsedPreview.parsed.educations?.length || 0}
              </Tag>
              <Tag color="cyan">
                {tr('Dự án:', 'Projects:')} {parsedPreview.parsed.projects?.length || 0}
              </Tag>
              <Tag color="green">
                {tr('Ngoại ngữ:', 'Languages:')} {parsedPreview.parsed.languages?.length || 0}
              </Tag>
            </div>

            {parsedPreview.parsed.workExperiences && parsedPreview.parsed.workExperiences.length > 0 && (
              <div style={{ fontSize: 13 }}>
                <strong>{tr('Kinh nghiệm trích xuất:', 'Extracted experiences:')}</strong>
                <ul style={{ margin: '4px 0 0 18px', padding: 0 }}>
                  {parsedPreview.parsed.workExperiences.slice(0, 4).map((w, i) => (
                    <li key={i}>
                      {w.position} — {w.company}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {parsedPreview.parsed.educations && parsedPreview.parsed.educations.length > 0 && (
              <div style={{ fontSize: 13 }}>
                <strong>{tr('Học vấn trích xuất:', 'Extracted education:')}</strong>
                <ul style={{ margin: '4px 0 0 18px', padding: 0 }}>
                  {parsedPreview.parsed.educations.slice(0, 3).map((e, i) => (
                    <li key={i}>
                      {e.school} {e.major ? `— ${e.major}` : ''} ({e.degree})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <Checkbox
              checked={replaceOnImport}
              onChange={(e) => setReplaceOnImport(e.target.checked)}
            >
              {tr(
                'Ghi đè dữ liệu cũ (nếu không chọn, hệ thống sẽ gộp thêm thông tin mới và giữ nguyên dữ liệu hiện có)',
                'Overwrite existing profile data (unchecked = merge new items and keep current data)',
              )}
            </Checkbox>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function CandidateCvPage() {
  return (
    <RoleGuard allowedRoles={['candidate']}>
      <CandidateCvContent />
    </RoleGuard>
  );
}
