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
            <ThunderboltOutlined /> {tr('Nền tảng tuyển dụng SME & Niche Market', 'SME & Niche Market Hiring Platform')}
          </span>
          <h1 className="auth-aside__title">
            {tr('Kết nối đúng người, đúng việc cùng', 'Match the right talent & roles with')}{' '}
            <span>JobNet</span>
          </h1>
          <p className="auth-aside__desc">
            {tr(
              'Tối ưu quy trình tìm việc và sàng lọc hồ sơ bằng tìm kiếm Elasticsearch, trợ lý AI LLaMA 3.3 và dữ liệu thống kê thị trường trực quan.',
              'Streamline job search and candidate screening with Elasticsearch, LLaMA 3.3 AI assistant, and live market analytics.',
            )}
          </p>
          <ul className="auth-benefits">
            <li className="auth-benefit">
              <span className="auth-benefit__icon">
                <RobotOutlined />
              </span>
              <div>
                <p className="auth-benefit__title">
                  {tr('Chatbot AI hỗ trợ ngôn ngữ tự nhiên', 'Natural-Language AI Job Chatbot')}
                </p>
                <p className="auth-benefit__desc">
                  {tr(
                    'Mô tả công việc mong muốn bằng câu hội thoại ngắn gọn, không cần lọc thủ công.',
                    'Describe your ideal role conversationally without manual filter juggling.',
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
                  {tr('Tin đăng kiểm duyệt & Gợi ý 105 điểm', 'Verified Jobs & 105-pt Scoring')}
                </p>
                <p className="auth-benefit__desc">
                  {tr(
                    'Mọi tin tuyển dụng đều được Admin xét duyệt; gợi ý ứng viên minh bạch theo 9 tiêu chí.',
                    'All job posts are Admin-reviewed; transparent candidate ranking across 9 criteria.',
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
