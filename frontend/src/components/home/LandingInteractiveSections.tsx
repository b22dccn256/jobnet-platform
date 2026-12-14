'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Input, Progress, Tag, message } from 'antd';
import {
  ArrowRightOutlined,
  BankOutlined,
  BarChartOutlined,
  BookFilled,
  BookOutlined,
  CheckCircleOutlined,
  EnvironmentOutlined,
  FireOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  SendOutlined,
  StarFilled,
} from '@ant-design/icons';
import { useLanguage } from '@/providers/LanguageProvider';
import SmartAvatar from '@/components/common/SmartAvatar';
import { Reveal } from '@/components/common/MotionPrimitives';

export interface SampleJobItem {
  id: string;
  title: string;
  company: string;
  salary: string;
  location: string;
  skills: string[];
  matchScore: number;
  level: string;
}

const SAMPLE_JOBS: SampleJobItem[] = [
  {
    id: 'sample-1',
    title: 'Senior Fullstack Engineer (Next.js / NestJS)',
    company: 'TechViet Solutions',
    salary: '30 - 45 triệu',
    location: 'Hà Nội',
    skills: ['TypeScript', 'React', 'Next.js', 'NestJS'],
    matchScore: 96,
    level: 'Senior',
  },
  {
    id: 'sample-2',
    title: 'Frontend Developer (React / TypeScript)',
    company: 'VinaCloud Digital',
    salary: '20 - 30 triệu',
    location: 'Hồ Chí Minh',
    skills: ['React', 'TypeScript', 'Ant Design', 'Redux'],
    matchScore: 92,
    level: 'Middle',
  },
  {
    id: 'sample-3',
    title: 'Backend Node.js / Microservices',
    company: 'FinPay SME',
    salary: '22 - 35 triệu',
    location: 'Hà Nội',
    skills: ['Node.js', 'NestJS', 'MongoDB', 'Docker'],
    matchScore: 89,
    level: 'Middle',
  },
  {
    id: 'sample-4',
    title: 'Python AI / Data Engineer (LLM & RAG)',
    company: 'DataMind Labs',
    salary: '25 - 40 triệu',
    location: 'Remote',
    skills: ['Python', 'LLM', 'FastAPI', 'Elasticsearch'],
    matchScore: 87,
    level: 'Middle',
  },
  {
    id: 'sample-5',
    title: 'Product UI/UX Designer',
    company: 'Sáng Tạo Studio',
    salary: '18 - 26 triệu',
    location: 'Đà Nẵng',
    skills: ['UI/UX', 'Figma', 'Design System'],
    matchScore: 84,
    level: 'Middle',
  },
  {
    id: 'sample-6',
    title: 'Junior Fullstack TypeScript',
    company: 'NextGen Commerce',
    salary: '14 - 20 triệu',
    location: 'Hồ Chí Minh',
    skills: ['TypeScript', 'React', 'Node.js'],
    matchScore: 81,
    level: 'Junior',
  },
];

interface SampleCandidateProfile {
  id: string;
  name: string;
  role: string;
  totalScore: number;
  breakdown: Array<{ label: string; score: number; max: number }>;
}

const SAMPLE_PROFILES: SampleCandidateProfile[] = [
  {
    id: 'cand-1',
    name: 'Nguyễn Văn An',
    role: 'Senior Fullstack (4 năm KN · TypeScript, NestJS, React)',
    totalScore: 96,
    breakdown: [
      { label: 'Kỹ năng chuyên môn', score: 33, max: 35 },
      { label: 'Kinh nghiệm làm việc', score: 23, max: 25 },
      { label: 'Cấp độ (Level)', score: 10, max: 10 },
      { label: 'Dự án thực tế', score: 9, max: 10 },
      { label: 'Chức danh mong muốn', score: 5, max: 5 },
      { label: 'Mức lương kỳ vọng', score: 5, max: 5 },
      { label: 'Địa điểm / Hình thức', score: 5, max: 5 },
      { label: 'Học vấn', score: 3, max: 5 },
      { label: 'Chất lượng hồ sơ', score: 3, max: 5 },
    ],
  },
  {
    id: 'cand-2',
    name: 'Trần Minh Đức',
    role: 'Middle Frontend (2.5 năm KN · React, Next.js, Tailwind)',
    totalScore: 82,
    breakdown: [
      { label: 'Kỹ năng chuyên môn', score: 28, max: 35 },
      { label: 'Kinh nghiệm làm việc', score: 18, max: 25 },
      { label: 'Cấp độ (Level)', score: 8, max: 10 },
      { label: 'Dự án thực tế', score: 8, max: 10 },
      { label: 'Chức danh mong muốn', score: 5, max: 5 },
      { label: 'Mức lương kỳ vọng', score: 5, max: 5 },
      { label: 'Địa điểm / Hình thức', score: 4, max: 5 },
      { label: 'Học vấn', score: 3, max: 5 },
      { label: 'Chất lượng hồ sơ', score: 3, max: 5 },
    ],
  },
  {
    id: 'cand-3',
    name: 'Lê Thu Hà',
    role: 'Junior Python / AI (1 năm KN · Python, FastAPI, NLP)',
    totalScore: 69,
    breakdown: [
      { label: 'Kỹ năng chuyên môn', score: 22, max: 35 },
      { label: 'Kinh nghiệm làm việc', score: 13, max: 25 },
      { label: 'Cấp độ (Level)', score: 6, max: 10 },
      { label: 'Dự án thực tế', score: 8, max: 10 },
      { label: 'Chức danh mong muốn', score: 4, max: 5 },
      { label: 'Mức lương kỳ vọng', score: 5, max: 5 },
      { label: 'Địa điểm / Hình thức', score: 4, max: 5 },
      { label: 'Học vấn', score: 4, max: 5 },
      { label: 'Chất lượng hồ sơ', score: 3, max: 5 },
    ],
  },
];

const AI_SAMPLE_PROMPTS = [
  {
    q: 'Tìm việc React hoặc Next.js tại Hà Nội lương từ 20 triệu',
    a: 'Tôi tìm thấy 2 vị trí phù hợp nhất: Senior Fullstack Engineer tại TechViet Solutions (30–45 triệu, Hà Nội) và Frontend React/TypeScript tại VinaCloud Digital (20–30 triệu). Bạn có muốn xem chi tiết yêu cầu kỹ năng không?',
  },
  {
    q: 'Có việc làm Python AI hoặc Data làm Remote không?',
    a: 'Hiện có vị trí Python AI / Data Engineer (LLM & RAG) tại DataMind Labs làm việc Remote, mức lương 25–40 triệu. Hồ sơ có kinh nghiệm FastAPI và Elasticsearch sẽ đạt điểm phù hợp cao.',
  },
  {
    q: 'CV của tôi cần bổ sung gì để đạt trên 90/105 điểm?',
    a: 'Để vượt mốc 90/105đ, bạn nên bổ sung: (1) Các từ khóa kỹ năng khớp JD như TypeScript, Docker; (2) Mô tả định lượng kết quả dự án thực tế; (3) Cập nhật mức lương & địa điểm mong muốn rõ ràng.',
  },
];

const FEATURED_COMPANIES = [
  { name: 'TechViet Solutions', field: 'Phần mềm & Cloud SME', openJobs: 8, location: 'Hà Nội' },
  { name: 'VinaCloud Digital', field: 'SaaS & Hạ tầng số', openJobs: 6, location: 'Hồ Chí Minh' },
  { name: 'FinPay SME', field: 'Fintech & Thanh toán', openJobs: 5, location: 'Hà Nội' },
  { name: 'DataMind Labs', field: 'Trí tuệ nhân tạo & Dữ liệu', openJobs: 4, location: 'Remote' },
];

const SALARY_BENCHMARKS = [
  { role: 'Frontend (React / Next.js)', min: 14, median: 24, max: 40 },
  { role: 'Backend (NestJS / Node.js)', min: 16, median: 27, max: 45 },
  { role: 'Python / AI Engineer', min: 18, median: 30, max: 52 },
  { role: 'Product UI/UX Designer', min: 12, median: 21, max: 35 },
];

interface LandingInteractiveSectionsProps {
  searchTerm: string;
  selectedLocation?: string;
}

export function LandingFeaturedJobsPreview({
  searchTerm,
  selectedLocation,
}: LandingInteractiveSectionsProps) {
  const { tr } = useLanguage();
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const filteredJobs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const loc = selectedLocation?.trim().toLowerCase();
    return SAMPLE_JOBS.filter((job) => {
      const matchQ =
        !q ||
        job.title.toLowerCase().includes(q) ||
        job.company.toLowerCase().includes(q) ||
        job.skills.some((s) => s.toLowerCase().includes(q));
      const matchLoc = !loc || job.location.toLowerCase().includes(loc);
      return matchQ && matchLoc;
    });
  }, [searchTerm, selectedLocation]);

  const toggleSave = (id: string, title: string) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id);
      if (exists) {
        message.info(tr(`Đã bỏ lưu "${title}"`, `Removed "${title}" from saved`));
        return prev.filter((item) => item !== id);
      }
      message.success(tr(`Đã lưu tin "${title}" vào danh sách xem nhanh`, `Saved "${title}" to quick list`));
      return [...prev, id];
    });
  };

  return (
    <section className="section landing-preview-section">
      <div className="container">
        <div className="section__head">
          <div>
            <span className="landing-pill">
              <FireOutlined /> {tr('Gợi ý nhanh & Độ phù hợp 105đ', 'Quick Picks & 105-pt Match')}
            </span>
            <h2 className="section__title" style={{ marginTop: 8 }}>
              {tr('Việc làm nổi bật / Gợi ý nhanh', 'Featured Jobs & Quick Recommendations')}
            </h2>
            <p className="section__subtitle">
              {searchTerm.trim() || selectedLocation
                ? tr(
                    `Đang lọc xem trước ${filteredJobs.length}/${SAMPLE_JOBS.length} vị trí phù hợp với tiêu chí tìm kiếm`,
                    `Previewing ${filteredJobs.length}/${SAMPLE_JOBS.length} matching roles`,
                  )
                : tr(
                    'Xem trước các vị trí IT tiêu biểu kèm điểm đánh giá phù hợp trên thang 105 điểm',
                    'Preview top tech positions with suitability scores out of 105 points',
                  )}
            </p>
          </div>
          <Link href="/jobs" className="section__link">
            {tr('Khám phá kho việc làm', 'Explore all jobs')} <ArrowRightOutlined />
          </Link>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="landing-empty-filter">
            <p style={{ margin: 0 }}>
              {tr('Không có tin mẫu khớp từ khóa', 'No sample jobs match')} <strong>"{searchTerm}"</strong>
              {selectedLocation ? ` ${tr('tại', 'in')} ${selectedLocation}` : ''}.
            </p>
            <Link href="/jobs">
              <Button type="primary" size="small">
                {tr('Tìm trong kho dữ liệu thật', 'Search live database')}
              </Button>
            </Link>
          </div>
        ) : (
          <div className="job-grid">
            {filteredJobs.map((job) => {
              const isSaved = savedIds.includes(job.id);
              const isHighlighted = Boolean(searchTerm.trim() || selectedLocation);
              return (
                <article
                  key={job.id}
                  className={`landing-job-card${isHighlighted ? ' is-highlighted' : ''}`}
                >
                  <div className="landing-job-card__top">
                    <span className="landing-score-badge">
                      <StarFilled /> {job.matchScore}/105đ
                    </span>
                    <button
                      type="button"
                      className={`landing-save-btn${isSaved ? ' is-saved' : ''}`}
                      onClick={() => toggleSave(job.id, job.title)}
                      aria-label="Lưu tin việc làm"
                    >
                      {isSaved ? <BookFilled /> : <BookOutlined />}
                    </button>
                  </div>

                  <h3 className="landing-job-card__title">{job.title}</h3>
                  <div className="landing-job-card__company">
                    <BankOutlined /> {job.company} · <Tag color="blue">{job.level}</Tag>
                  </div>

                  <div className="landing-job-card__meta">
                    <span className="landing-job-card__salary">{job.salary}</span>
                    <span>
                      <EnvironmentOutlined /> {job.location}
                    </span>
                  </div>

                  <div className="landing-job-card__skills">
                    {job.skills.map((skill) => (
                      <span key={skill} className="skill-chip">
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="landing-job-card__foot">
                    <Link href={`/jobs?q=${encodeURIComponent(job.skills[0] || job.title)}`}>
                      <Button type="primary" ghost size="small">
                        {tr('Xem chi tiết nhanh', 'Quick view')} <ArrowRightOutlined />
                      </Button>
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function LandingAiAndMarketSections() {
  const { tr } = useLanguage();
  const [selectedProfileId, setSelectedProfileId] = useState(SAMPLE_PROFILES[0].id);
  const [selectedPromptIdx, setSelectedPromptIdx] = useState(0);
  const [customQuestion, setCustomQuestion] = useState('');
  const [customReply, setCustomReply] = useState<string | null>(null);

  const activeProfile =
    SAMPLE_PROFILES.find((p) => p.id === selectedProfileId) || SAMPLE_PROFILES[0];
  const activePrompt = AI_SAMPLE_PROMPTS[selectedPromptIdx];

  const handleAskDemo = () => {
    const q = customQuestion.trim();
    if (!q) return;
    setCustomReply(
      tr(
        `Hệ thống đã phân tích yêu cầu "${q}". Mở Trợ lý AI đầy đủ để nhận danh sách việc làm thực tế và tư vấn chi tiết hơn.`,
        `Analyzed "${q}". Open the full AI Assistant to get live matching jobs and tailored advice.`,
      ),
    );
    setCustomQuestion('');
  };

  return (
    <>
      {/* 2. Khối trải nghiệm AI & Chấm điểm CV 105 điểm */}
      <section className="section section--muted">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="landing-pill">
                <SafetyCertificateOutlined /> {tr('Công nghệ lõi JobNet', 'JobNet Core Technology')}
              </span>
              <h2 className="section__title" style={{ marginTop: 8 }}>
                {tr(
                  'Trải nghiệm Chấm điểm 105đ & Trợ lý AI thông minh',
                  '105-pt CV Scoring & Smart AI Assistant',
                )}
              </h2>
              <p className="section__subtitle">
                {tr(
                  'Minh bạch hóa mức độ phù hợp hồ sơ và hỗ trợ tìm việc bằng hội thoại tiếng Việt tự nhiên',
                  'Transparent profile matching and conversational AI job search',
                )}
              </p>
            </div>
          </div>

          <div className="landing-dual-grid">
            {/* Panel A: Chấm điểm 105 điểm */}
            <div className="landing-studio-card">
              <div className="landing-studio-card__head">
                <div>
                  <h3 className="landing-studio-card__title">
                    <SafetyCertificateOutlined style={{ color: '#059669' }} />{' '}
                    {tr('Chấm điểm ứng viên 105đ (Dành cho NTD)', '105-pt Candidate Scoring (For Employers)')}
                  </h3>
                  <p className="landing-studio-card__sub">
                    {tr(
                      'Mô phỏng công cụ sàng lọc 9 tiêu chí dành cho Nhà tuyển dụng SME',
                      'Preview the 9-criteria screening engine built for SME Employers',
                    )}
                  </p>
                </div>
                <span className="landing-score-total">{activeProfile.totalScore}/105đ</span>
              </div>

              <div className="landing-profile-tabs">
                {SAMPLE_PROFILES.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={`landing-profile-tab${p.id === activeProfile.id ? ' is-active' : ''}`}
                    onClick={() => setSelectedProfileId(p.id)}
                  >
                    <strong>{p.name}</strong>
                    <span>{p.totalScore}/105đ</span>
                  </button>
                ))}
              </div>

              <div className="landing-profile-role">{activeProfile.role}</div>

              <div className="landing-breakdown-list">
                {activeProfile.breakdown.map((item) => {
                  const pct = Math.round((item.score / item.max) * 100);
                  return (
                    <div key={item.label} className="landing-breakdown-row">
                      <div className="landing-breakdown-row__head">
                        <span>{item.label}</span>
                        <strong>
                          {item.score}/{item.max}đ
                        </strong>
                      </div>
                      <Progress
                        percent={pct}
                        showInfo={false}
                        size="small"
                        strokeColor={pct >= 80 ? '#059669' : pct >= 60 ? '#2563eb' : '#d97706'}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Panel B: Trợ lý AI LLaMA 3.3 */}
            <div className="landing-studio-card">
              <div className="landing-studio-card__head">
                <div>
                  <h3 className="landing-studio-card__title">
                    <RobotOutlined style={{ color: '#2563eb' }} />{' '}
                    {tr('Trợ lý AI tìm việc', 'AI Job Assistant')}
                  </h3>
                  <p className="landing-studio-card__sub">
                    {tr(
                      'Chọn câu hỏi mẫu hoặc nhập thử yêu cầu tìm việc',
                      'Choose a sample prompt or type your own job query',
                    )}
                  </p>
                </div>
                <Link href="/chatbot">
                  <Button type="primary" size="small">
                    {tr('Mở Trợ lý AI', 'Open AI Assistant')} <ArrowRightOutlined />
                  </Button>
                </Link>
              </div>

              <div className="landing-ai-prompts">
                {AI_SAMPLE_PROMPTS.map((item, idx) => (
                  <button
                    key={item.q}
                    type="button"
                    className={`landing-ai-chip${idx === selectedPromptIdx && !customReply ? ' is-active' : ''}`}
                    onClick={() => {
                      setSelectedPromptIdx(idx);
                      setCustomReply(null);
                    }}
                  >
                    {item.q}
                  </button>
                ))}
              </div>

              <div className="landing-ai-chatbox">
                <div className="landing-ai-bubble landing-ai-bubble--user">
                  {customReply ? 'Câu hỏi thử nghiệm của bạn' : activePrompt.q}
                </div>
                <div className="landing-ai-bubble landing-ai-bubble--bot">
                  <CheckCircleOutlined style={{ color: '#059669', marginRight: 6 }} />
                  {customReply || activePrompt.a}
                </div>
              </div>

              <div className="landing-ai-input">
                <Input
                  placeholder={tr(
                    'Nhập thử câu hỏi (vd: Tìm việc NestJS tại Hà Nội)...',
                    'Try asking (e.g. NestJS jobs in Hanoi)...',
                  )}
                  value={customQuestion}
                  onChange={(e) => setCustomQuestion(e.target.value)}
                  onPressEnter={handleAskDemo}
                />
                <Button type="primary" icon={<SendOutlined />} onClick={handleAskDemo}>
                  {tr('Thử', 'Try')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Khu vực Doanh nghiệp tiêu biểu & Thống kê thị trường lương */}
      <section className="section">
        <div className="container">
          <div className="landing-dual-grid">
            {/* Doanh nghiệp tiêu biểu */}
            <div>
              <div className="section__head" style={{ marginBottom: 16 }}>
                <div>
                  <h2 className="section__title">{tr('Doanh nghiệp tiêu biểu', 'Featured Companies')}</h2>
                  <p className="section__subtitle">
                    {tr('Các đối tác công nghệ đang mở tuyển trên JobNet', 'Tech employers hiring on JobNet')}
                  </p>
                </div>
                <Link href="/companies" className="section__link">
                  {tr('Xem tất cả', 'View all')} <ArrowRightOutlined />
                </Link>
              </div>

              <Reveal>
                <div className="landing-company-grid">
                  {FEATURED_COMPANIES.map((comp) => (
                    <Link
                      key={comp.name}
                      href="/companies"
                      className="landing-company-card"
                    >
                      <SmartAvatar
                        name={comp.name}
                        className="job-card__logo"
                        style={{ width: 44, height: 44, fontSize: 15, flexShrink: 0 }}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <h3 className="landing-company-card__name">{comp.name}</h3>
                        <p className="landing-company-card__field">{comp.field}</p>
                        <div className="landing-company-card__meta">
                          <Tag color="blue" style={{ margin: 0 }}>
                            {comp.openJobs} {tr('vị trí', 'roles')}
                          </Tag>
                          <span style={{ whiteSpace: 'nowrap' }}>{comp.location}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </Reveal>
            </div>

            {/* Thống kê thị trường lương */}
            <div>
              <div className="section__head" style={{ marginBottom: 16 }}>
                <div>
                  <h2 className="section__title">{tr('Bức tranh lương thị trường', 'Market Salary Snapshot')}</h2>
                  <p className="section__subtitle">
                    {tr(
                      'Khoảng lương Min – Trung vị – Max (triệu VNĐ/tháng)',
                      'Min – Median – Max monthly salary range (Million VND)',
                    )}
                  </p>
                </div>
                <Link href="/market-insights" className="section__link">
                  {tr('Chi tiết', 'Details')} <BarChartOutlined />
                </Link>
              </div>

              <div className="landing-salary-card">
                {SALARY_BENCHMARKS.map((row) => {
                  const scaleMax = 55;
                  const leftPct = Math.round((row.min / scaleMax) * 100);
                  const widthPct = Math.round(((row.max - row.min) / scaleMax) * 100);
                  const medianPct = Math.round((row.median / scaleMax) * 100);
                  return (
                    <div key={row.role} className="landing-salary-row">
                      <div className="landing-salary-row__head">
                        <strong>{row.role}</strong>
                        <span>
                          {tr(
                            `${row.min}tr · `,
                            `${row.min}M · `,
                          )}
                          <b>{tr(`TV ${row.median}tr`, `Med ${row.median}M`)}</b>
                          {tr(` · ${row.max}tr`, ` · ${row.max}M`)}
                        </span>
                      </div>
                      <div className="landing-salary-track">
                        <div
                          className="landing-salary-range"
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        />
                        <div
                          className="landing-salary-median"
                          style={{ left: `${medianPct}%` }}
                          title={tr(`Trung vị: ${row.median} triệu`, `Median: ${row.median}M`)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
