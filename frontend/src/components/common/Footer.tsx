'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Modal } from 'antd';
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
  { href: '/recommended', vi: 'Việc làm gợi ý AI', en: 'AI Recommended Jobs' },
  { href: '/saved', vi: 'Việc làm đã lưu', en: 'Saved Jobs' },
];

const EMPLOYER_LINKS = [
  { href: '/register?role=employer', vi: 'Đăng ký nhà tuyển dụng', en: 'Employer Sign Up' },
  { href: '/employer/jobs/new', vi: 'Đăng tin tuyển dụng', en: 'Post a Job' },
  { href: '/employer/upgrade', vi: 'Gói dịch vụ đăng tin', en: 'Premium Plans' },
  { href: '/employer/suggestions', vi: 'Gợi ý ứng viên 105đ', en: '105-pt Candidate Match' },
  { href: '/employer/candidates', vi: 'Quản lý ứng viên', en: 'Manage Applicants' },
];

type SupportDocKey = 'guide' | 'faq' | 'terms' | 'privacy';

const SUPPORT_DOCS: Array<{
  key: SupportDocKey;
  vi: string;
  en: string;
  bodyVi: string[];
  bodyEn: string[];
}> = [
  {
    key: 'guide',
    vi: 'Hướng dẫn sử dụng',
    en: 'User Guide',
    bodyVi: [
      '1. Ứng viên: Đăng ký tài khoản, hoàn thiện Hồ sơ CV trực tuyến (/cv) để hệ thống tự động gợi ý việc làm phù hợp theo thang 105 điểm (/recommended) và ứng tuyển chỉ với 1 chạm.',
      '2. Nhà tuyển dụng: Tạo hồ sơ doanh nghiệp, đăng tin tuyển dụng và sử dụng tính năng Gợi ý ứng viên tự động để rút ngắn thời gian sàng lọc.',
      '3. Trợ lý AI: Đặt câu hỏi bằng tiếng Việt tự nhiên để tìm việc theo kỹ năng, địa điểm, mức lương hoặc nhờ tư vấn tối ưu CV.',
    ],
    bodyEn: [
      '1. Candidates: Create an account and complete your online CV (/cv) to unlock 105-point job matching (/recommended) and one-click applications.',
      '2. Employers: Set up your company profile, publish job openings, and shortlist top candidates automatically.',
      '3. AI Assistant: Ask natural-language questions to search jobs, benchmark salaries, or improve your CV.',
    ],
  },
  {
    key: 'faq',
    vi: 'Câu hỏi thường gặp (FAQ)',
    en: 'FAQ',
    bodyVi: [
      '• Thang điểm 105đ được tính như thế nào? Hệ thống đánh giá minh bạch trên 9 tiêu chí gồm kỹ năng chuyên môn (35đ), kinh nghiệm (25đ), cấp bậc (10đ), dự án thực tế (10đ), chức danh, mức lương, địa điểm, học vấn và chất lượng hồ sơ.',
      '• Tin tuyển dụng có được kiểm duyệt không? Mọi tin tuyển dụng mới đều đi qua quy trình kiểm duyệt trước khi hiển thị công khai.',
      '• Tôi có thể tải lên CV PDF sẵn có không? Có, bạn có thể dùng Hồ sơ trực tuyến trên JobNet hoặc tải lên tệp PDF/DOC/DOCX tối đa 5MB khi ứng tuyển.',
    ],
    bodyEn: [
      '• How does 105-point scoring work? Profiles are transparently scored across 9 weighted criteria including skills, experience, level, projects, title, salary, location, education, and completeness.',
      '• Are job postings verified? Yes, all new job listings undergo moderation review before going live.',
      '• Can I upload my own PDF CV? Yes, you can apply with either your JobNet CV profile or an uploaded PDF/DOC/DOCX file (up to 5MB).',
    ],
  },
  {
    key: 'terms',
    vi: 'Điều khoản dịch vụ',
    en: 'Terms of Service',
    bodyVi: [
      'Người dùng cam kết cung cấp thông tin hồ sơ và tin tuyển dụng trung thực, không đăng tải nội dung vi phạm pháp luật hoặc lừa đảo tuyển dụng.',
      'JobNet có quyền tạm ẩn hoặc gỡ bỏ các tin tuyển dụng không đạt tiêu chuẩn kiểm duyệt nhằm bảo vệ trải nghiệm ứng viên.',
    ],
    bodyEn: [
      'Users agree to provide accurate profile and job posting information and refrain from fraudulent or unlawful content.',
      'JobNet reserves the right to hide or remove listings that do not meet moderation standards to protect job seekers.',
    ],
  },
  {
    key: 'privacy',
    vi: 'Chính sách bảo mật dữ liệu',
    en: 'Privacy Policy',
    bodyVi: [
      'Thông tin cá nhân và hồ sơ CV của ứng viên được mã hóa mật khẩu an toàn và chỉ chia sẻ với nhà tuyển dụng khi bạn chủ động ứng tuyển hoặc bật trạng thái tìm việc.',
      'Bạn có toàn quyền chỉnh sửa, xuất PDF hoặc tắt trạng thái hiển thị hồ sơ bất cứ lúc nào tại mục Hồ sơ CV.',
    ],
    bodyEn: [
      'Personal information and CV data are securely stored and only shared with employers when you apply or enable active job-seeking status.',
      'You retain full control to edit, export, or toggle profile visibility at any time from your CV settings.',
    ],
  },
];

const HIDDEN_FOOTER_PREFIXES = [
  '/admin',
  '/employer',
  '/chatbot',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
];

export default function AppFooter() {
  const pathname = usePathname();
  const { lang, tr } = useLanguage();
  const [activeDoc, setActiveDoc] = useState<SupportDocKey | null>(null);
  const currentDoc = SUPPORT_DOCS.find((d) => d.key === activeDoc) || null;

  if (pathname && HIDDEN_FOOTER_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return null;
  }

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
              {SUPPORT_DOCS.map((doc) => (
                <li key={doc.key}>
                  <button
                    type="button"
                    className="site-footer__link-btn"
                    onClick={() => setActiveDoc(doc.key)}
                  >
                    {tr(doc.vi, doc.en)}
                  </button>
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

      <Modal
        open={Boolean(currentDoc)}
        onCancel={() => setActiveDoc(null)}
        footer={null}
        title={currentDoc ? tr(currentDoc.vi, currentDoc.en) : ''}
        width={560}
      >
        {currentDoc && (
          <div style={{ display: 'grid', gap: 12, color: '#334155', lineHeight: 1.65, fontSize: 14 }}>
            {(lang === 'EN' ? currentDoc.bodyEn : currentDoc.bodyVi).map((para, idx) => (
              <p key={idx} style={{ margin: 0 }}>
                {para}
              </p>
            ))}
          </div>
        )}
      </Modal>
    </footer>
  );
}
