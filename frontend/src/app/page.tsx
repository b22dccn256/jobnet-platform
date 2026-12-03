'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Empty, Input, Select, Skeleton } from 'antd';
import {
  AppstoreOutlined,
  ArrowRightOutlined,
  BarChartOutlined,
  EnvironmentOutlined,
  RobotOutlined,
  SafetyCertificateOutlined,
  SearchOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import JobCardItem from '@/components/common/JobCardItem';
import { startRouteProgress } from '@/components/common/RouteProgressBar';
import {
  LandingAiAndMarketSections,
  LandingFeaturedJobsPreview,
} from '@/components/home/LandingInteractiveSections';
import { jobsService } from '@/services/jobs.service';
import { useLanguage } from '@/providers/LanguageProvider';

const HOT_KEYWORDS = ['TypeScript', 'NestJS', 'React', 'Next.js', 'Python', 'UI/UX'];

export default function HomePage() {
  const router = useRouter();
  const { tr } = useLanguage();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLocation, setSelectedLocation] = useState<string | undefined>(undefined);

  const { data: jobsData, isLoading: jobsLoading } = useQuery({
    queryKey: ['latestJobs'],
    queryFn: () => jobsService.getJobs({ limit: 6 }),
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
        <div className="container hero__inner">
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
              'Giải pháp tuyển dụng tinh gọn dành cho doanh nghiệp SME và ứng viên công nghệ — tích hợp chỉ mục Elasticsearch, chấm điểm hồ sơ 105 điểm và thống kê thị trường trực tiếp.',
              'Streamlined hiring for SMEs and tech talent — powered by Elasticsearch search, 105-point CV matching, and live market insights.',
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
              <strong>{jobsData?.total ?? '10+'}</strong>
              <span>{tr('Vị trí đã kiểm duyệt', 'Verified positions')}</span>
            </div>
            <div className="hero__metric-sep" aria-hidden />
            <div className="hero__metric">
              <strong>{tr('105đ', '105pt')}</strong>
              <span>{tr('Thang chấm độ phù hợp', 'Suitability scoring scale')}</span>
            </div>
            <div className="hero__metric-sep" aria-hidden />
            <div className="hero__metric">
              <strong>LLaMA 3.3</strong>
              <span>{tr('Trợ lý hội thoại tiếng Việt', 'Conversational AI assistant')}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="features">
        <div className="container features__grid">
          <article className="feature-card">
            <div className="feature-card__icon">
              <RobotOutlined />
            </div>
            <div>
              <h2 className="feature-card__title">{tr('Trợ lý AI LLaMA 3.3', 'LLaMA 3.3 AI Assistant')}</h2>
              <p className="feature-card__desc">
                {tr(
                  'Tra cứu việc làm bằng câu tự nhiên qua Groq API tốc độ cao, đối chiếu trực tiếp dữ liệu thật.',
                  'Search jobs using natural language via high-speed Groq API backed by live listings.',
                )}
              </p>
            </div>
          </article>
          <article
            className="feature-card"
            style={{ '--accent': '#059669', '--accent-soft': '#ecfdf5' } as React.CSSProperties}
          >
            <div className="feature-card__icon">
              <SafetyCertificateOutlined />
            </div>
            <div>
              <h2 className="feature-card__title">
                {tr('Kiểm duyệt & Chấm điểm 105đ', 'Moderation & 105-pt Scoring')}
              </h2>
              <p className="feature-card__desc">
                {tr(
                  'Tin tuyển dụng qua bước duyệt của Admin; xếp hạng hồ sơ minh bạch trên 9 tiêu chí.',
                  'Admin-verified postings with transparent candidate ranking across 9 weighted criteria.',
                )}
              </p>
            </div>
          </article>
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
        </div>
      </section>

      {categoriesData?.items && categoriesData.items.length > 0 && (
        <section className="section">
          <div className="container">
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
            <div className="category-grid">
              {categoriesData.items.slice(0, 8).map((cat) => (
                <Link key={cat._id} href={`/jobs?category=${cat._id}`} className="category-card">
                  <div className="category-card__top">
                    <span className="category-card__badge">
                      <AppstoreOutlined />
                    </span>
                    <ArrowRightOutlined className="category-card__arrow" />
                  </div>
                  <h3 className="category-card__name">{cat.name}</h3>
                  <p className="category-card__desc">{cat.description || tr('Khám phá việc làm mới', 'Explore open roles')}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="container">
          <div className="section__head">
            <div>
              <h2 className="section__title">{tr('Việc làm mới phê duyệt', 'Latest Approved Jobs')}</h2>
              <p className="section__subtitle">
                {tr('Cập nhật liên tục từ các doanh nghiệp đang tuyển dụng', 'Continuously updated from verified employers')}
              </p>
            </div>
            <Link href="/jobs" className="section__link">
              {tr('Tất cả việc làm', 'View all jobs')} <ArrowRightOutlined />
            </Link>
          </div>

          {jobsLoading ? (
            <div className="job-grid">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="job-card job-card--skeleton">
                  <Skeleton active avatar paragraph={{ rows: 2 }} />
                </div>
              ))}
            </div>
          ) : jobsData?.items && jobsData.items.length > 0 ? (
            <div className="job-grid">
              {jobsData.items.map((job) => (
                <JobCardItem key={job._id} job={job} />
              ))}
            </div>
          ) : (
            <Empty description={tr('Chưa có tin tuyển dụng nào được đăng tải', 'No jobs posted yet')} />
          )}
        </div>
      </section>

      <LandingFeaturedJobsPreview searchTerm={searchTerm} selectedLocation={selectedLocation} />

      <LandingAiAndMarketSections />

      <section className="section section--muted">
        <div className="container">
          <div className="cta-banner">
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
              <Link href="/register?role=employer">
                <Button type="primary" size="large">
                  {tr('Tạo tài khoản Nhà tuyển dụng', 'Create Employer Account')}
                </Button>
              </Link>
              <Link href="/market-insights">
                <Button size="large" icon={<BarChartOutlined />}>
                  {tr('Xem báo cáo thị trường', 'View Market Insights')}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
