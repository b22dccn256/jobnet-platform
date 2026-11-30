'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Button, Card, Empty, Skeleton, Space, Tag } from 'antd';
import { FundOutlined, RocketOutlined } from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { marketService } from '@/services/market.service';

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
  const { data, isLoading } = useQuery({
    queryKey: ['marketOverview'],
    queryFn: () => marketService.getOverview(),
  });

  const sourceLabel =
    data?.source === 'market_insights' || data?.source === 'scraped_jobs'
      ? 'Đa nguồn tham khảo (TopDev, Remotive, Arbeitnow)'
      : 'Tin nội bộ JobNet';

  if (isLoading) {
    return (
      <div className="container section">
        <div className="section__head">
          <div>
            <h1 className="section__title">Thống kê &amp; Xu hướng thị trường tuyển dụng</h1>
            <p className="section__subtitle">
              Tổng hợp số lượng việc làm theo ngành nghề từ các nền tảng tham khảo bằng TF-IDF Cosine Similarity &amp; Linear Regression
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
        <Empty description="Chưa có dữ liệu thống kê thị trường" />
      </div>
    );
  }

  return (
    <div className="container section">
      <div className="section__head">
        <div>
          <h1 className="section__title">Thống kê &amp; Xu hướng thị trường tuyển dụng</h1>
          <p className="section__subtitle">
            Phân tích cơ cấu ngành nghề, tỷ trọng nhu cầu và tốc độ tăng trưởng từ các cổng việc làm tham khảo (TF-IDF + Hồi quy tuyến tính)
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
            Kỳ {data.period} · {sourceLabel}
          </Tag>
          <Link href="/jobs">
            <Button type="primary" icon={<RocketOutlined />}>
              Tìm việc theo xu hướng
            </Button>
          </Link>
        </Space>
      </div>

      <MarketInsightsCharts data={data} />
    </div>
  );
}
