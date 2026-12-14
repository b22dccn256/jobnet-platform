'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Empty, Input, Select, Skeleton } from 'antd';
import {
  AppstoreOutlined,
  ArrowRightOutlined,
  BarChartOutlined,
  BgColorsOutlined,
  BuildOutlined,
  CheckCircleFilled,
  CloudServerOutlined,
  CodeOutlined,
  DollarOutlined,
  EnvironmentOutlined,
  LineChartOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  ShoppingOutlined,
  TeamOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import JobCardItem from '@/components/common/JobCardItem';
import type { RootState } from '@/store';
import {
  AnimatedCounter,
  Reveal,
  StaggerGrid,
  StaggerItem,
} from '@/components/common/MotionPrimitives';
import { startRouteProgress } from '@/components/common/RouteProgressBar';
import { LandingAiAndMarketSections } from '@/components/home/LandingInteractiveSections';
import {
  LandingCvBuilderBanner,
  LandingEmployerSpotlight,
  LandingHighSalaryBand,
  LandingTestimonialsSection,
} from '@/components/home/LandingCommercialSections';
import { jobsService } from '@/services/jobs.service';
import { useLanguage } from '@/providers/LanguageProvider';

const HOT_KEYWORDS = ['TypeScript', 'NestJS', 'React', 'Next.js', 'Python', 'UI/UX'];

function getCategoryIcon(name: string, index: number): ReactNode {
  const lower = name.toLowerCase();
  if (lower.includes('công nghệ') || lower.includes('phần mềm') || lower.includes('it')) {
    return <CodeOutlined />;
  }
  if (lower.includes('dữ liệu') || lower.includes('ai') || lower.includes('phân tích')) {
    return <CloudServerOutlined />;
  }
  if (lower.includes('thiết kế') || lower.includes('sáng tạo') || lower.includes('ui')) {
    return <BgColorsOutlined />;
  }
  if (lower.includes('marketing') || lower.includes('kinh doanh') || lower.includes('bán hàng')) {
    return <LineChartOutlined />;
  }
  if (lower.includes('tài chính') || lower.includes('kế toán') || lower.includes('ngân hàng')) {
    return <DollarOutlined />;
  }
  if (lower.includes('nhân sự') || lower.includes('hành chính')) {
    return <TeamOutlined />;
  }
  if (lower.includes('thương mại') || lower.includes('bán lẻ')) {
    return <ShoppingOutlined />;
  }
  if (lower.includes('kỹ thuật') || lower.includes('xây dựng')) {
    return <BuildOutlined />;
  }
  const fallbacks = [
    <CodeOutlined key="0" />,
    <LineChartOutlined key="1" />,
    <BgColorsOutlined key="2" />,
    <CloudServerOutlined key="3" />,
    <TeamOutlined key="4" />,
    <AppstoreOutlined key="5" />,
  ];
  return fallbacks[index % fallbacks.length];
}

export default function HomePage() {
  const router = useRouter();
  const { tr } = useLanguage();
  const { user, accessToken, hydrated } = useSelector((state: RootState) => state.auth);
  const [mounted, setMounted] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<string | undefined>(undefined);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentRole = mounted && hydrated && accessToken && user ? user.role : null;

  const { data: jobsData, isLoading: jobsLoading } = useQuery({
    queryKey: ['latestJobs'],
    queryFn: () => jobsService.getJobs({ limit: 8 }),
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => jobsService.getCategories(),
  });

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set('q', searchTerm.trim());
    if (selectedLocation) params.set('location', selectedLocation);
    const target = `/jobs?${params.toString()}`;
    startRouteProgress(target);
    router.push(target);
  };

  return (
    <>
      <section className="hero">
        <div className="container hero__split">
          <div className="hero__inner">
            <span className="hero__badge">
              <ThunderboltOutlined /> {tr('Nền tảng kết nối việc làm thông minh', 'Smart Job Matching Platform')}
            </span>
            <h1 className="hero__title">
              {tr(
                'Tìm đúng cơ hội nghề nghiệp bằng dữ liệu & AI thực chiến',
                'Discover the right career opportunities with practical AI & market data',
              )}
            </h1>
            <p className="hero__subtitle">
              {tr(
                'Giải pháp tuyển dụng tinh gọn dành cho doanh nghiệp SME và ứng viên công nghệ — tìm kiếm tức thì, chấm điểm độ phù hợp CV 105 điểm và thống kê lương thị trường trực quan.',
                'Streamlined hiring for SMEs and tech talent — instant search, 105-point CV matching, and live market salary insights.',
              )}
            </p>

            <div className="search-box">
              <div className="search-box__field">
                <Input
                  size="large"
                  variant="borderless"
                  placeholder={tr(
                    'Vị trí, kỹ năng (NestJS, React, Python...)',
                    'Job title, skills (NestJS, React, Python...)',
                  )}
                  prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onPressEnter={handleSearch}
                />
              </div>
              <div className="search-box__field">
                <Select
                  size="large"
                  variant="borderless"
                  placeholder={tr('Tất cả địa điểm', 'All locations')}
                  allowClear
                  value={selectedLocation}
                  onChange={(val) => setSelectedLocation(val)}
                  suffixIcon={<EnvironmentOutlined style={{ color: '#94a3b8' }} />}
                  options={[
                    { value: 'Hà Nội', label: tr('Hà Nội', 'Hanoi') },
                    { value: 'Hồ Chí Minh', label: tr('TP. Hồ Chí Minh', 'Ho Chi Minh City') },
                    { value: 'Đà Nẵng', label: tr('Đà Nẵng', 'Da Nang') },
                    { value: 'Remote', label: tr('Làm việc từ xa', 'Remote') },
                  ]}
                />
              </div>
              <div className="search-box__submit">
                <Button
                  type="primary"
                  size="large"
                  className="btn-coral"
                  icon={<SearchOutlined />}
                  onClick={handleSearch}
                >
                  {tr('Tìm việc ngay', 'Search Jobs')}
                </Button>
              </div>
            </div>

            <div className="hero__keywords">
              <span>{tr('Tìm nhanh:', 'Popular:')}</span>
              {HOT_KEYWORDS.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  className="keyword-chip"
                  onClick={() => {
                    const target = `/jobs?q=${encodeURIComponent(kw)}`;
                    startRouteProgress(target);
                    router.push(target);
                  }}
                >
                  {kw}
                </button>
              ))}
            </div>

            <div className="hero__metrics">
              <div className="hero__metric">
                <strong>
                  <AnimatedCounter value={jobsData?.total ?? 12} suffix="+" />
                </strong>
                <span>{tr('Vị trí đã kiểm duyệt', 'Verified positions')}</span>
              </div>
              <div className="hero__metric-sep" aria-hidden />
              <div className="hero__metric">
                <strong>
                  <AnimatedCounter value={105} suffix={tr('đ', 'pt')} />
                </strong>
                <span>{tr('Thang chấm độ phù hợp', 'Suitability scoring scale')}</span>
              </div>
              <div className="hero__metric-sep" aria-hidden />
              <div className="hero__metric">
                <strong>AI 24/7</strong>
                <span>{tr('Trợ lý hội thoại tiếng Việt', 'Conversational AI assistant')}</span>
              </div>
            </div>
          </div>

          <div className="hero__visual" aria-hidden="true">
            <div className="hero__visual-frame">
              <img
                src="/images/hero-career.jpg"
                alt={tr('Không gian tìm việc thông minh JobNet', 'JobNet smart career workspace')}
                className="hero__visual-img"
              />
              <div className="hero__floating-card hero__floating-card--top">
                <CheckCircleFilled style={{ color: '#10b981', fontSize: 18 }} />
                <div>
                  <strong>92%</strong>
                  <span>{tr('Độ phù hợp CV', 'CV Match Rate')}</span>
                </div>
              </div>
              <div className="hero__floating-card hero__floating-card--bottom">
                <span className="hero__live-dot" />
                <div>
                  <strong>{tr('Gợi ý tức thì', 'Instant Match')}</strong>
                  <span>{tr('Cập nhật lương thực tế', 'Live salary benchmarks')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="features">
        <div className="container">
          <StaggerGrid className="features__grid">
            <StaggerItem>
              <article className="feature-card">
                <div className="feature-card__icon">
                  <RobotOutlined />
                </div>
                <div>
                  <h2 className="feature-card__title">{tr('Trợ lý AI tìm việc 24/7', '24/7 AI Career Assistant')}</h2>
                  <p className="feature-card__desc">
                    {tr(
                      'Tra cứu việc làm bằng câu hội thoại tự nhiên, phân tích điểm mạnh CV và gợi ý vị trí sát nhu cầu.',
                      'Search jobs conversationally, analyze CV strengths, and receive tailored role matches.',
                    )}
                  </p>
                </div>
              </article>
            </StaggerItem>
            <StaggerItem>
              <article
                className="feature-card"
                style={{ '--accent': '#059669', '--accent-soft': '#ecfdf5' } as React.CSSProperties}
              >
                <div className="feature-card__icon">
                  <SafetyCertificateOutlined />
                </div>
                <div>
                  <h2 className="feature-card__title">
                    {tr('Kiểm duyệt & Chấm điểm 105đ', 'Verified & 105-pt Scoring')}
                  </h2>
                  <p className="feature-card__desc">
                    {tr(
                      'Tin tuyển dụng được kiểm duyệt minh bạch; xếp hạng hồ sơ rõ ràng trên 9 tiêu chí chuyên môn.',
                      'Verified postings with transparent candidate ranking across 9 weighted criteria.',
                    )}
                  </p>
                </div>
              </article>
            </StaggerItem>
            <StaggerItem>
              <article
                className="feature-card"
                style={{ '--accent': '#d97706', '--accent-soft': '#fef3c7' } as React.CSSProperties}
              >
                <div className="feature-card__icon">
                  <BarChartOutlined />
                </div>
                <div>
                  <h2 className="feature-card__title">{tr('Bức tranh lương thị trường', 'Market Salary Benchmark')}</h2>
                  <p className="feature-card__desc">
                    {tr(
                      'So sánh khoảng lương trung bình, trung vị theo ngành, kỹ năng dẫn đầu và nhu cầu tuyển dụng.',
                      'Compare average and median salaries by industry, top skills, and hiring demand.',
                    )}
                  </p>
                </div>
              </article>
            </StaggerItem>
          </StaggerGrid>
        </div>
      </section>

      {categoriesData?.items && categoriesData.items.length > 0 && (
        <section className="section">
          <div className="container">
            <Reveal>
              <div className="section__head">
                <div>
                  <h2 className="section__title">{tr('Ngành nghề trọng điểm', 'Key Industries')}</h2>
                  <p className="section__subtitle">
                    {tr('Lọc nhanh cơ hội theo nhóm chuyên môn', 'Browse opportunities by specialization')}
                  </p>
                </div>
                <Link href="/jobs" className="section__link">
                  {tr('Xem tất cả ngành', 'All industries')} <ArrowRightOutlined />
                </Link>
              </div>
            </Reveal>
            <StaggerGrid className="category-grid">
              {categoriesData.items.slice(0, 8).map((cat, idx) => (
                <StaggerItem key={cat._id}>
                  <Link href={`/jobs?category=${cat._id}`} className="category-card">
                    <div className="category-card__top">
                      <span className="category-card__badge">
                        {getCategoryIcon(cat.name, idx)}
                      </span>
                      <ArrowRightOutlined className="category-card__arrow" />
                    </div>
                    <h3 className="category-card__name">{cat.name}</h3>
                    <p className="category-card__desc">
                      {cat.description || tr('Khám phá việc làm mới', 'Explore open roles')}
                    </p>
                  </Link>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container">
          <Reveal>
            <div className="section__head">
              <div>
                <h2 className="section__title">{tr('Việc làm mới phê duyệt', 'Latest Approved Jobs')}</h2>
                <p className="section__subtitle">
                  {tr('Cập nhật liên tục từ các doanh nghiệp đang tuyển dụng', 'Continuously updated from verified employers')}
                </p>
              </div>
              <Link href="/jobs" className="section__link">
                {tr('Khám phá toàn bộ việc làm', 'View all jobs')} <ArrowRightOutlined />
              </Link>
            </div>
          </Reveal>

          {jobsLoading ? (
            <div className="job-grid">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="job-card job-card--skeleton">
                  <Skeleton active avatar paragraph={{ rows: 2 }} />
                </div>
              ))}
            </div>
          ) : jobsData?.items && jobsData.items.length > 0 ? (
            <StaggerGrid className="job-grid">
              {jobsData.items.map((job) => (
                <StaggerItem key={job._id}>
                  <JobCardItem job={job} />
                </StaggerItem>
              ))}
            </StaggerGrid>
          ) : (
            <Empty description={tr('Chưa có tin tuyển dụng nào được đăng tải', 'No jobs posted yet')} />
          )}
        </div>
      </section>

      <LandingHighSalaryBand />

      <LandingEmployerSpotlight />

      {currentRole !== 'employer' && currentRole !== 'admin' && <LandingCvBuilderBanner />}

      <LandingAiAndMarketSections />

      <LandingTestimonialsSection />

      {currentRole !== 'candidate' && (
        <section className="section">
          <div className="container">
            <Reveal>
              <div className="cta-banner cta-banner--visual">
                <div className="cta-banner__left">
                  <div className="cta-banner__copy">
                    <h2 className="cta__title">
                      {tr('Dành cho Doanh nghiệp SME đang mở rộng đội ngũ', 'Built for Growing SME Teams')}
                    </h2>
                    <p className="cta__desc" style={{ marginBottom: 0 }}>
                      {tr(
                        'Đăng tin trong 2 phút, quản lý phễu ứng viên tập trung và mở khóa gợi ý ứng viên tự động theo thang 105 điểm qua cổng thanh toán VNPay.',
                        'Post a job in 2 minutes, manage applicants in one place, and unlock 105-point candidate matching via VNPay.',
                      )}
                    </p>
                  </div>
                  <div className="cta__actions">
                    <Link href={currentRole === 'employer' ? '/employer/dashboard' : '/register?role=employer'}>
                      <Button type="primary" size="large" className="btn-coral">
                        {currentRole === 'employer'
                          ? tr('Vào Kênh Nhà tuyển dụng', 'Open Employer Hub')
                          : tr('Tạo tài khoản Nhà tuyển dụng', 'Create Employer Account')}
                      </Button>
                    </Link>
                    <Link href="/market-insights">
                      <Button size="large" icon={<BarChartOutlined />}>
                        {tr('Xem báo cáo thị trường', 'View Market Insights')}
                      </Button>
                    </Link>
                  </div>
                </div>
                <div className="cta-banner__media">
                  <img
                    src="/images/sme-hiring.jpg"
                    alt={tr('Giải pháp tuyển dụng cho doanh nghiệp SME', 'SME Hiring Solution')}
                    loading="lazy"
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
}
