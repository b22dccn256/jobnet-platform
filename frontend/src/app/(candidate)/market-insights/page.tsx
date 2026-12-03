'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Button, Card, Empty, Skeleton, Space, Tag } from 'antd';
import { FundOutlined, RocketOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { marketService } from '@/services/market.service';
import { useLanguage } from '@/providers/LanguageProvider';

const MarketInsightsCharts = dynamic(
  () => import('@/components/candidate/MarketInsightsCharts'),
  {
    ssr: false,
    loading: () => (
      <Card style={{ borderRadius: 14 }}>
        <Skeleton active paragraph={{ rows: 8 }} />
      </Card>
    ),
  },
);

export default function MarketInsightsPage() {
  const { tr } = useLanguage();
  const { data, isLoading } = useQuery({
    queryKey: ['marketOverview'],
    queryFn: () => marketService.getOverview(),
  });

  const sourceLabel =
    data?.source === 'market_insights' || data?.source === 'scraped_jobs'
      ? tr(
          'Đa nguồn tham khảo (TopDev, Remotive, Arbeitnow)',
          'Multi-source public feeds (TopDev, Remotive, Arbeitnow)',
        )
      : tr('Tin nội bộ JobNet', 'JobNet internal listings');

  if (isLoading) {
    return (
      <div className="container section">
        <div className="section__head">
          <div>
            <h1 className="section__title">
              {tr('Thống kê & Xu hướng thị trường tuyển dụng', 'Hiring Market Insights & Trends')}
            </h1>
            <p className="section__subtitle">
              {tr(
                'Tổng hợp số lượng việc làm theo ngành nghề từ các nền tảng tham khảo bằng TF-IDF Cosine Similarity & Linear Regression',
                'Aggregated job demand across industries via TF-IDF Cosine Similarity & Linear Regression',
              )}
            </p>
          </div>
        </div>
        <Card style={{ borderRadius: 14 }}>
          <Skeleton active paragraph={{ rows: 8 }} />
        </Card>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container section">
        <Empty description={tr('Chưa có dữ liệu thống kê thị trường', 'No market insights available yet')} />
      </div>
    );
  }

  return (
    <div className="container section">
      <div className="section__head">
        <div>
          <h1 className="section__title">
            {tr('Thống kê & Xu hướng thị trường tuyển dụng', 'Hiring Market Insights & Trends')}
          </h1>
          <p className="section__subtitle">
            {tr(
              'Phân tích cơ cấu ngành nghề, tỷ trọng nhu cầu và tốc độ tăng trưởng từ các cổng việc làm tham khảo (TF-IDF + Hồi quy tuyến tính)',
              'Industry share, demand trends, and salary benchmarks across public job boards (TF-IDF + OLS Regression)',
            )}
          </p>
        </div>
        <Space wrap style={{ maxWidth: '100%' }}>
          <Tag
            color="blue"
            icon={<FundOutlined />}
            style={{
              padding: '4px 10px',
              margin: 0,
              whiteSpace: 'normal',
              maxWidth: '100%',
              height: 'auto',
              lineHeight: 1.4,
            }}
          >
            {tr('Kỳ', 'Period')} {data.period} · {sourceLabel}
          </Tag>
          <Link href="/jobs">
            <Button type="primary" icon={<RocketOutlined />}>
              {tr('Tìm việc theo xu hướng', 'Explore Trending Jobs')}
            </Button>
          </Link>
        </Space>
      </div>

      <MarketInsightsCharts data={data} />
    </div>
  );
}
