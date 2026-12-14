'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Skeleton, Tag } from 'antd';
import {
  ArrowRightOutlined,
  CheckCircleFilled,
  DollarCircleOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  FireFilled,
  LeftOutlined,
  RightOutlined,
  StarFilled,
  TeamOutlined,
} from '@ant-design/icons';
import { AnimatePresence, motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import SmartAvatar from '@/components/common/SmartAvatar';
import { Reveal } from '@/components/common/MotionPrimitives';
import { formatSalary, getWorkModeLabel } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import { employerService } from '@/services/employer.service';
import { jobsService } from '@/services/jobs.service';

const SPOTLIGHT_COVERS = [
  '/images/employer-cover-1.jpg',
  '/images/employer-cover-2.jpg',
  '/images/sme-hiring.jpg',
];

const TESTIMONIALS = [
  {
    name: 'Nguyễn Minh Hoàng',
    roleVi: 'Senior Backend Engineer · Hà Nội',
    roleEn: 'Senior Backend Engineer · Hanoi',
    quoteVi:
      'Điểm mình thích nhất ở JobNet là tính năng gợi ý việc làm kèm tỷ lệ phù hợp (%) rất trực quan. Nhìn vào là biết CV còn thiếu kỹ năng nào để bổ sung trước khi bấm ứng tuyển, tiết kiệm rất nhiều thời gian.',
    quoteEn:
      'What I love most about JobNet is the intuitive match-percentage recommendations. I can immediately see which skills to highlight in my CV before applying.',
  },
  {
    name: 'Trần Thảo Linh',
    roleVi: 'HR Manager · VinaCloud Digital',
    roleEn: 'HR Manager · VinaCloud Digital',
    quoteVi:
      'Đội ngũ SME như bên mình không có nhiều thời gian lọc hàng trăm hồ sơ thủ công. JobNet tự động xếp hạng ứng viên sát JD giúp rút ngắn gần một nửa thời gian tuyển dụng.',
    quoteEn:
      'As a growing SME, we do not have time to screen hundreds of resumes manually. JobNet automatically ranks candidates against our JD and cut our hiring time nearly in half.',
  },
  {
    name: 'Lê Quốc Khánh',
    roleVi: 'Frontend Developer (Next.js) · TP. Hồ Chí Minh',
    roleEn: 'Frontend Developer (Next.js) · HCMC',
    quoteVi:
      'Mình thử hỏi Trợ lý AI tìm việc React làm hybrid lương trên 20 triệu và nhận được đúng 4 vị trí đang mở kèm bảng lương trung vị thị trường để tự tin deal lương.',
    quoteEn:
      'I asked the AI Assistant for hybrid React roles above 20M VND and instantly got matching openings alongside market median salary benchmarks to negotiate confidently.',
  },
  {
    name: 'Phạm Bảo Ngọc',
    roleVi: 'Talent Acquisition Lead · VietPay FinTech',
    roleEn: 'Talent Acquisition Lead · VietPay FinTech',
    quoteVi:
      'Giao diện đăng tin gọn gàng, hồ sơ ứng viên trình bày rõ ràng theo mẫu CV chuẩn và quy trình phản hồi trực tiếp ngay trên hệ thống rất chuyên nghiệp.',
    quoteEn:
      'Posting jobs is effortless, candidate profiles are cleanly structured, and managing interview stages directly on JobNet feels super polished.',
  },
];

/**
 * 1. Dark Contrast High-Salary Jobs Band (inspired by VietnamWorks "$1,000+ Jobs")
 */
export function LandingHighSalaryBand() {
  const { lang, tr } = useLanguage();
  const { data, isLoading } = useQuery({
    queryKey: ['highSalaryJobsBand'],
    queryFn: () => jobsService.getJobs({ salaryMin: 25_000_000, limit: 6 }),
    staleTime: 60_000,
  });

  const jobs = data?.items || [];

  return (
    <section className="high-salary-band">
      <div className="container">
        <Reveal>
          <div className="high-salary-band__head">
            <div>
              <span className="high-salary-band__pill">
                <FireFilled /> {tr('Đãi ngộ nổi bật · Từ 25 triệu+', 'Top Compensation · 25M+ VND')}
              </span>
              <h2 className="high-salary-band__title">
                {tr('Việc làm lương cao phù hợp với bạn', 'High-Salary Opportunities for You')}
              </h2>
              <p className="high-salary-band__sub">
                {tr(
                  'Tuyển chọn các vị trí công nghệ & quản lý có mức thu nhập công khai hấp dẫn từ doanh nghiệp đã kiểm duyệt',
                  'Curated senior & specialist roles with transparent, competitive salaries from verified employers',
                )}
              </p>
            </div>
            <Link href="/jobs" className="high-salary-band__more">
              {tr('Xem tất cả', 'View all')} <ArrowRightOutlined />
            </Link>
          </div>
        </Reveal>

        {isLoading ? (
          <div className="high-salary-grid">
            {[1, 2, 3].map((i) => (
              <div key={i} className="high-salary-card">
                <Skeleton active paragraph={{ rows: 2 }} />
              </div>
            ))}
          </div>
        ) : jobs.length > 0 ? (
          <div className="high-salary-grid">
            {jobs.map((job) => {
              const compObj =
                typeof job.company === 'object' && job.company !== null ? job.company : null;
              const companyName =
                compObj?.name || job.companyName || tr('Doanh nghiệp tuyển dụng', 'Hiring Company');
              const companyLogo = compObj?.logo || job.companyLogo;

              return (
                <Link key={job._id} href={`/jobs/${job._id}`} className="high-salary-card">
                  <div className="high-salary-card__top">
                    <SmartAvatar
                      src={companyLogo}
                      name={companyName}
                      className="high-salary-card__logo"
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="high-salary-card__company">{companyName}</div>
                      <span className="high-salary-card__hot">
                        <FireFilled /> Hot
                      </span>
                    </div>
                  </div>

                  <h3 className="high-salary-card__title">{job.title}</h3>

                  <div className="high-salary-card__meta">
                    {job.location && (
                      <span>
                        <EnvironmentOutlined /> {job.location}
                      </span>
                    )}
                    {job.workMode && <span>· {getWorkModeLabel(job.workMode, lang)}</span>}
                  </div>

                  <div className="high-salary-card__foot">
                    <span className="high-salary-card__salary">
                      <DollarCircleOutlined /> {formatSalary(job.salaryMin, job.salaryMax, lang)}
                    </span>
                    <ArrowRightOutlined className="high-salary-card__arrow" />
                  </div>
                </Link>
              );
            })}
          </div>
        ) : null}

        <div className="high-salary-band__cta">
          <Link href="/jobs">
            <Button size="large" ghost className="high-salary-band__btn">
              {tr('Khám phá thêm việc làm lương cao', 'Explore more high-salary jobs')}{' '}
              <ArrowRightOutlined />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * 2. Featured Employer Spotlight Carousel (cover photo + overlapping elevated white info card)
 */
export function LandingEmployerSpotlight() {
  const { tr } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);

  const { data } = useQuery({
    queryKey: ['spotlightCompanies'],
    queryFn: () => employerService.getCompanies({ limit: 6 }),
    staleTime: 60_000,
  });

  const companies = data?.items || [];
  if (companies.length === 0) return null;

  const current = companies[activeIndex % companies.length];
  const coverUrl = SPOTLIGHT_COVERS[activeIndex % SPOTLIGHT_COVERS.length];

  const handlePrev = () =>
    setActiveIndex((prev) => (prev - 1 + companies.length) % companies.length);
  const handleNext = () => setActiveIndex((prev) => (prev + 1) % companies.length);

  return (
    <section className="section">
      <div className="container">
        <Reveal>
          <div className="section__head">
            <div>
              <h2 className="section__title">
                {tr('Nhà tuyển dụng nổi bật', 'Featured Employers Spotlight')}
              </h2>
              <p className="section__subtitle">
                {tr(
                  'Khám phá môi trường làm việc và cơ hội phát triển tại các doanh nghiệp công nghệ hàng đầu',
                  'Explore work culture and open opportunities at leading tech employers',
                )}
              </p>
            </div>
            <Link href="/companies" className="section__link">
              {tr('Tất cả doanh nghiệp', 'All companies')} <ArrowRightOutlined />
            </Link>
          </div>
        </Reveal>

        <div className="spotlight-wrap">
          <button
            type="button"
            className="spotlight-nav spotlight-nav--prev"
            onClick={handlePrev}
            aria-label={tr('Doanh nghiệp trước', 'Previous employer')}
          >
            <LeftOutlined />
          </button>

          <AnimatePresence mode="wait">
            <motion.div
              key={current._id}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="spotlight-slide"
            >
              <div className="spotlight-cover">
                <img src={coverUrl} alt={current.name} />
                <div className="spotlight-cover__scrim" />
              </div>

              <div className="spotlight-card">
                <div className="spotlight-card__left">
                  <SmartAvatar
                    src={current.logo}
                    name={current.name}
                    className="spotlight-card__logo"
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="spotlight-card__badges">
                      {current.industry && (
                        <Tag color="blue" style={{ margin: 0 }}>
                          {current.industry}
                        </Tag>
                      )}
                      {current.size && (
                        <span className="spotlight-card__meta">
                          <TeamOutlined /> {current.size}
                        </span>
                      )}
                      {current.address && (
                        <span className="spotlight-card__meta">
                          <EnvironmentOutlined /> {current.address}
                        </span>
                      )}
                    </div>
                    <h3 className="spotlight-card__name">{current.name}</h3>
                    <p className="spotlight-card__desc">
                      {current.description ||
                        tr(
                          'Doanh nghiệp đang mở rộng đội ngũ công nghệ và sản phẩm với môi trường làm việc hiện đại, minh bạch.',
                          'Growing tech & product employer offering a modern, transparent workplace.',
                        )}
                    </p>
                  </div>
                </div>

                <div className="spotlight-card__cta">
                  <Link href={`/companies/${current._id}`}>
                    <Button type="primary" size="large" className="btn-coral">
                      {tr('Khám phá ngay', 'Explore Now')} <ArrowRightOutlined />
                    </Button>
                  </Link>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          <button
            type="button"
            className="spotlight-nav spotlight-nav--next"
            onClick={handleNext}
            aria-label={tr('Doanh nghiệp tiếp theo', 'Next employer')}
          >
            <RightOutlined />
          </button>

          <div className="spotlight-dots" role="tablist" aria-label="Employer slides">
            {companies.map((c, idx) => (
              <button
                key={c._id}
                type="button"
                className={`spotlight-dot${idx === activeIndex ? ' is-active' : ''}`}
                onClick={() => setActiveIndex(idx)}
                aria-label={c.name}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * 3. CV Builder Promo Banner (inspired by VietnamWorks WowCV)
 */
export function LandingCvBuilderBanner() {
  const { tr } = useLanguage();

  return (
    <section className="section">
      <div className="container">
        <Reveal>
          <div className="cv-promo-banner">
            <div className="cv-promo-banner__copy">
              <span className="cv-promo-banner__badge">
                <FileTextOutlined /> {tr('JobNet CV Studio · Tối ưu gợi ý AI', 'JobNet CV Studio · AI Match Ready')}
              </span>
              <h2 className="cv-promo-banner__title">
                {tr('Tạo CV ấn tượng & ', 'Build a standout CV & ')}
                <span>{tr('mở khóa gợi ý việc làm chuẩn xác', 'unlock precision job matching')}</span>
              </h2>
              <p className="cv-promo-banner__desc">
                {tr(
                  'Chọn mẫu CV chuyên nghiệp, xuất PDF sắc nét trong 1 chạm và xem ngay mức độ phù hợp (%) của hồ sơ với từng vị trí tuyển dụng.',
                  'Pick a modern template, export print-ready PDFs in one click, and instantly see your match percentage for every opening.',
                )}
              </p>

              <ul className="cv-promo-banner__list">
                <li>
                  <CheckCircleFilled style={{ color: '#059669' }} />{' '}
                  {tr('3 mẫu CV hiện đại (Modern · Classic · Minimal) chuẩn ATS', '3 ATS-friendly templates (Modern · Classic · Minimal)')}
                </li>
                <li>
                  <CheckCircleFilled style={{ color: '#059669' }} />{' '}
                  {tr('Tự động đánh giá mức độ phù hợp (%) theo kỹ năng & kinh nghiệm', 'Automatic match percentage (%) based on skills & experience')}
                </li>
                <li>
                  <CheckCircleFilled style={{ color: '#059669' }} />{' '}
                  {tr('Ứng tuyển nhanh 1 chạm & chia sẻ link CV trực tuyến', 'One-click applications & shareable online CV link')}
                </li>
              </ul>

              <div className="cv-promo-banner__actions">
                <Link href="/cv">
                  <Button type="primary" size="large" className="btn-coral">
                    {tr('Tạo CV ngay', 'Create CV Now')} <ArrowRightOutlined />
                  </Button>
                </Link>
                <Link href="/recommended">
                  <Button size="large">
                    {tr('Xem việc làm gợi ý', 'View Recommended Jobs')}
                  </Button>
                </Link>
              </div>
            </div>

            <div className="cv-promo-banner__visual">
              <img
                src="/images/cv-showcase.jpg"
                alt={tr('Mẫu CV trực tuyến JobNet Studio', 'JobNet Studio CV templates showcase')}
                loading="lazy"
              />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/**
 * 4. Candidate & Employer Testimonials Carousel (2-column social proof)
 */
export function LandingTestimonialsSection() {
  const { lang, tr } = useLanguage();
  const [pairIdx, setPairIdx] = useState(0);
  const totalPairs = Math.ceil(TESTIMONIALS.length / 2);
  const visible = TESTIMONIALS.slice(pairIdx * 2, pairIdx * 2 + 2);

  return (
    <section className="section section--muted">
      <div className="container">
        <Reveal>
          <div className="section__head">
            <div>
              <h2 className="section__title">
                {tr('Ứng viên & Doanh nghiệp nói gì về JobNet', 'What Candidates & Employers Say')}
              </h2>
              <p className="section__subtitle">
                {tr(
                  'Trải nghiệm thực tế từ cộng đồng tìm việc và nhà tuyển dụng SME',
                  'Real feedback from our job-seeking community and SME hiring teams',
                )}
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="testimonial-nav-btn"
                onClick={() => setPairIdx((p) => (p - 1 + totalPairs) % totalPairs)}
                aria-label={tr('Trước', 'Previous')}
              >
                <LeftOutlined />
              </button>
              <button
                type="button"
                className="testimonial-nav-btn"
                onClick={() => setPairIdx((p) => (p + 1) % totalPairs)}
                aria-label={tr('Tiếp', 'Next')}
              >
                <RightOutlined />
              </button>
            </div>
          </div>
        </Reveal>

        <AnimatePresence mode="wait">
          <motion.div
            key={pairIdx}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24 }}
            className="testimonials-grid"
          >
            {visible.map((item) => (
              <article key={item.name} className="testimonial-card">
                <span className="testimonial-card__quote-mark" aria-hidden="true">
                  “
                </span>
                <div className="testimonial-card__stars" aria-label="5/5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <StarFilled key={s} />
                  ))}
                </div>
                <p className="testimonial-card__text">
                  {lang === 'EN' ? item.quoteEn : item.quoteVi}
                </p>
                <div className="testimonial-card__author">
                  <SmartAvatar
                    name={item.name}
                    className="job-card__logo"
                    style={{ width: 42, height: 42, fontSize: 14 }}
                  />
                  <div>
                    <strong>{item.name}</strong>
                    <span>{lang === 'EN' ? item.roleEn : item.roleVi}</span>
                  </div>
                </div>
              </article>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
