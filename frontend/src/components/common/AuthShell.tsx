'use client';

import { BarChartOutlined, RobotOutlined, SafetyCertificateOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useLanguage } from '@/providers/LanguageProvider';

export default function AuthShell({ children }: { children: React.ReactNode }) {
  const { tr } = useLanguage();

  return (
    <section className="auth-shell">
      <div className="container auth-shell__inner">
        <aside className="auth-aside">
          <span className="auth-aside__badge">
            <ThunderboltOutlined /> {tr('Nền tảng tuyển dụng thông minh cho SME', 'Smart Hiring Platform for SMEs')}
          </span>
          <h1 className="auth-aside__title">
            {tr('Kết nối đúng người, đúng việc cùng', 'Match the right talent & roles with')}{' '}
            <span>JobNet</span>
          </h1>
          <p className="auth-aside__desc">
            {tr(
              'Tối ưu hành trình tìm việc và sàng lọc hồ sơ bằng tìm kiếm thông minh, trợ lý AI tiếng Việt và dữ liệu lương thị trường trực quan.',
              'Streamline job search and candidate screening with smart search, AI career assistant, and live market salary analytics.',
            )}
          </p>

          <div className="auth-aside__visual">
            <img
              src="/images/auth-workspace.jpg"
              alt={tr('Không gian kết nối nghề nghiệp JobNet', 'JobNet AI career workspace')}
            />
          </div>

          <ul className="auth-benefits">
            <li className="auth-benefit">
              <span className="auth-benefit__icon">
                <RobotOutlined />
              </span>
              <div>
                <p className="auth-benefit__title">
                  {tr('Trợ lý AI tìm việc theo ngôn ngữ tự nhiên', 'Natural-Language AI Job Assistant')}
                </p>
                <p className="auth-benefit__desc">
                  {tr(
                    'Mô tả công việc mong muốn bằng câu hội thoại ngắn gọn, nhận gợi ý ngay lập tức.',
                    'Describe your ideal role conversationally and get instant recommendations.',
                  )}
                </p>
              </div>
            </li>
            <li className="auth-benefit">
              <span className="auth-benefit__icon">
                <SafetyCertificateOutlined />
              </span>
              <div>
                <p className="auth-benefit__title">
                  {tr('Tin đăng kiểm duyệt & Chấm điểm 105đ', 'Verified Jobs & 105-pt Scoring')}
                </p>
                <p className="auth-benefit__desc">
                  {tr(
                    'Mọi tin tuyển dụng đều được xét duyệt kỹ lưỡng; gợi ý hồ sơ minh bạch theo 9 tiêu chí.',
                    'All job posts are verified; transparent candidate ranking across 9 criteria.',
                  )}
                </p>
              </div>
            </li>
            <li className="auth-benefit">
              <span className="auth-benefit__icon">
                <BarChartOutlined />
              </span>
              <div>
                <p className="auth-benefit__title">
                  {tr('Phân tích mức lương trung bình & trung vị', 'Average & Median Salary Analytics')}
                </p>
                <p className="auth-benefit__desc">
                  {tr(
                    'Nắm bắt mặt bằng thu nhập và kỹ năng nổi bật trước khi ứng tuyển.',
                    'Understand market compensation and hot skills before applying.',
                  )}
                </p>
              </div>
            </li>
          </ul>
        </aside>

        <div className="auth-card">{children}</div>
      </div>
    </section>
  );
}
