'use client';

import Link from 'next/link';
import {
  EnvironmentOutlined,
  GithubOutlined,
  MailOutlined,
} from '@ant-design/icons';
import { useLanguage } from '@/providers/LanguageProvider';

const CANDIDATE_LINKS = [
  { href: '/jobs', vi: 'Tìm kiếm việc làm', en: 'Browse Jobs' },
  { href: '/companies', vi: 'Danh sách công ty', en: 'Companies' },
  { href: '/chatbot', vi: 'Trợ lý AI tìm việc', en: 'AI Job Assistant' },
  { href: '/market-insights', vi: 'Xu hướng thị trường', en: 'Market Insights' },
  { href: '/recommended', vi: 'Chấm điểm CV 105đ', en: '105-pt CV Matching' },
  { href: '/saved', vi: 'Việc làm đã lưu', en: 'Saved Jobs' },
];

const EMPLOYER_LINKS = [
  { href: '/register?role=employer', vi: 'Đăng ký nhà tuyển dụng', en: 'Employer Sign Up' },
  { href: '/employer/jobs/new', vi: 'Đăng tin tuyển dụng', en: 'Post a Job' },
  { href: '/employer/upgrade', vi: 'Gói dịch vụ đăng tin', en: 'Premium Plans' },
  { href: '/employer/suggestions', vi: 'Gợi ý ứng viên 105đ', en: '105-pt Candidate Match' },
  { href: '/employer/candidates', vi: 'Quản lý ứng viên', en: 'Manage Applicants' },
];

const SUPPORT_LINKS = [
  { href: '/jobs', vi: 'Hướng dẫn sử dụng', en: 'User Guide' },
  { href: '/chatbot', vi: 'Câu hỏi thường gặp (FAQ)', en: 'FAQ' },
  { href: '/market-insights', vi: 'Điều khoản dịch vụ', en: 'Terms of Service' },
  { href: '/companies', vi: 'Chính sách bảo mật dữ liệu', en: 'Privacy Policy' },
];

export default function AppFooter() {
  const { tr } = useLanguage();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid site-footer__grid--5">
          <div>
            <p className="site-footer__brand">
              JobNet<span>.</span>
            </p>
            <p className="site-footer__text">
              {tr(
                'Hệ thống kết nối việc làm thông minh, tối ưu tuyển dụng cho doanh nghiệp SME và hỗ trợ ứng viên tìm việc thuận tiện cùng trợ lý AI.',
                'Smart job matching platform optimizing hiring for SMEs and helping candidates find jobs effortlessly with AI.',
              )}
            </p>
            <div className="site-footer__contact">
              <span>
                <MailOutlined /> contact@jobnet.vn
              </span>
              <span>
                <EnvironmentOutlined /> {tr('Hà Nội · TP. Hồ Chí Minh · Đà Nẵng', 'Hanoi · Ho Chi Minh City · Da Nang')}
              </span>
            </div>
          </div>

          <div>
            <p className="site-footer__title">{tr('Dành cho ứng viên', 'For Candidates')}</p>
            <ul className="site-footer__links">
              {CANDIDATE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{tr(link.vi, link.en)}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="site-footer__title">{tr('Dành cho nhà tuyển dụng', 'For Employers')}</p>
            <ul className="site-footer__links">
              {EMPLOYER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{tr(link.vi, link.en)}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="site-footer__title">{tr('Hỗ trợ & Pháp lý', 'Support & Legal')}</p>
            <ul className="site-footer__links">
              {SUPPORT_LINKS.map((link) => (
                <li key={link.vi}>
                  <Link href={link.href}>{tr(link.vi, link.en)}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="site-footer__title">{tr('Đồ án tốt nghiệp', 'Graduation Project')}</p>
            <p className="site-footer__text">
              {tr('Học viện Công nghệ Bưu chính Viễn thông', 'Posts and Telecommunications Institute of Technology')}
              <br />
              {tr('GVHD: Vũ Văn Thỏa', 'Advisor: Vu Van Thoa')}
              <br />
              Nguyễn Mạnh Tuấn – B22DCCN760
              <br />
              Nguyễn Duy Hà – B22DCCN256
            </p>
          </div>
        </div>

        <div className="site-footer__bottom site-footer__bottom--bar">
          <span>&copy; {new Date().getFullYear()} JobNet Platform. All rights reserved.</span>

          <div className="site-footer__meta-actions">
            <span className="site-footer__status">
              <span className="site-footer__status-dot" aria-hidden />
              {tr('Hệ thống hoạt động bình thường', 'All systems operational')}
            </span>

            <a
              href="https://github.com/b22dccn256/jobnet-platform"
              target="_blank"
              rel="noopener noreferrer"
              className="site-footer__social"
              aria-label="GitHub JobNet Platform"
            >
              <GithubOutlined /> GitHub
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
