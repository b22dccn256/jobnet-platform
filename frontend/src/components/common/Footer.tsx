'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  EnvironmentOutlined,
  GithubOutlined,
  GlobalOutlined,
  MailOutlined,
} from '@ant-design/icons';

const CANDIDATE_LINKS = [
  { href: '/jobs', label: 'Tìm kiếm việc làm' },
  { href: '/companies', label: 'Danh sách công ty' },
  { href: '/chatbot', label: 'Trợ lý AI tìm việc' },
  { href: '/market-insights', label: 'Xu hướng thị trường' },
  { href: '/recommended', label: 'Chấm điểm CV 105đ' },
  { href: '/saved', label: 'Việc làm đã lưu' },
];

const EMPLOYER_LINKS = [
  { href: '/register?role=employer', label: 'Đăng ký nhà tuyển dụng' },
  { href: '/employer/jobs/new', label: 'Đăng tin tuyển dụng' },
  { href: '/employer/upgrade', label: 'Gói dịch vụ đăng tin' },
  { href: '/employer/suggestions', label: 'Gợi ý ứng viên 105đ' },
  { href: '/employer/candidates', label: 'Quản lý ứng viên' },
];

const SUPPORT_LINKS = [
  { href: '/jobs', label: 'Hướng dẫn sử dụng' },
  { href: '/chatbot', label: 'Câu hỏi thường gặp (FAQ)' },
  { href: '/market-insights', label: 'Điều khoản dịch vụ' },
  { href: '/companies', label: 'Chính sách bảo mật dữ liệu' },
];

export default function AppFooter() {
  const [lang, setLang] = useState<'VI' | 'EN'>('VI');

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid site-footer__grid--5">
          <div>
            <p className="site-footer__brand">
              JobNet<span>.</span>
            </p>
            <p className="site-footer__text">
              Hệ thống kết nối việc làm thông minh, tối ưu tuyển dụng cho doanh nghiệp SME và hỗ trợ
              ứng viên tìm việc thuận tiện cùng trợ lý AI.
            </p>
            <div className="site-footer__contact">
              <span>
                <MailOutlined /> contact@jobnet.vn
              </span>
              <span>
                <EnvironmentOutlined /> Hà Nội · TP. Hồ Chí Minh · Đà Nẵng
              </span>
            </div>
          </div>

          <div>
            <p className="site-footer__title">Dành cho ứng viên</p>
            <ul className="site-footer__links">
              {CANDIDATE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="site-footer__title">Dành cho nhà tuyển dụng</p>
            <ul className="site-footer__links">
              {EMPLOYER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="site-footer__title">Hỗ trợ &amp; Pháp lý</p>
            <ul className="site-footer__links">
              {SUPPORT_LINKS.map((link) => (
                <li key={link.label}>
                  <Link href={link.href}>{link.label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="site-footer__title">Đồ án tốt nghiệp</p>
            <p className="site-footer__text">
              Học viện Công nghệ Bưu chính Viễn thông
              <br />
              GVHD: Vũ Văn Thỏa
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
              Hệ thống hoạt động bình thường
            </span>

            <div className="site-footer__lang" role="group" aria-label="Chọn ngôn ngữ">
              <GlobalOutlined />
              <button
                type="button"
                className={lang === 'VI' ? 'is-active' : ''}
                onClick={() => setLang('VI')}
              >
                VI
              </button>
              <span>/</span>
              <button
                type="button"
                className={lang === 'EN' ? 'is-active' : ''}
                onClick={() => setLang('EN')}
              >
                EN
              </button>
            </div>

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
