'use client';

import Link from 'next/link';
import { Card, Empty, Progress, Space, Table, Tag } from 'antd';
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  BarChartOutlined,
  BulbOutlined,
  DatabaseOutlined,
  FireOutlined,
  GlobalOutlined,
  MinusOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  CategoryTrendRow,
  MarketOverview,
  SalaryByCategoryRow,
  SourceBreakdownRow,
} from '@/types';

const toTrieu = (val?: number) => Math.round(((val || 0) / 1_000_000) * 10) / 10;

const INDUSTRY_COLORS = [
  '#2563eb',
  '#4f46e5',
  '#0284c7',
  '#0d9488',
  '#059669',
  '#d97706',
  '#7c3aed',
  '#ea580c',
  '#64748b',
];

const TREND_BADGE: Record<
  CategoryTrendRow['trend'],
  { color: string; label: string; icon: React.ReactNode }
> = {
  rising: { color: 'success', label: 'Tăng nóng', icon: <ArrowUpOutlined /> },
  stable: { color: 'processing', label: 'Ổn định', icon: <MinusOutlined /> },
  cooling: { color: 'warning', label: 'Hạ nhiệt', icon: <ArrowDownOutlined /> },
};

export default function MarketInsightsCharts({ data }: { data: MarketOverview }) {
  const categoryTrends = data.categoryTrends || [];
  const sourceBreakdown = data.sourceBreakdown || [];

  const totalAnalyzed =
    data.totalAnalyzedJobs ??
    categoryTrends.reduce((sum, r) => sum + r.count, 0) ??
    0;

  const topIndustry = categoryTrends[0] || null;
  const risingCount = categoryTrends.filter((c) => c.trend === 'rising').length;
  const fastestGrowing =
    [...categoryTrends].sort((a, b) => b.growthPercent - a.growthPercent || b.count - a.count)[0] ||
    null;

  const salaryChartData = (data.salaryByCategory || []).map((row) => ({
    category: row._id,
    avgSalary: toTrieu(((row.avgMin || 0) + (row.avgMax || 0)) / 2),
    medianSalary: toTrieu(
      ((row.medianMin ?? row.avgMin ?? 0) + (row.medianMax ?? row.avgMax ?? 0)) / 2,
    ),
    count: row.count,
  }));

  return (
    <div style={{ display: 'grid', gap: 24, minWidth: 0 }}>
      {/* 1. KPI Summary Strip */}
      <div className="sugg-kpi-grid">
        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon">
            <DatabaseOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">Tin tuyển dụng phân tích</div>
            <strong className="sugg-kpi-card__value">{totalAnalyzed} tin</strong>
          </div>
        </div>

        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon" style={{ background: '#4f46e5' }}>
            <GlobalOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">Nguồn tham khảo công khai</div>
            <strong className="sugg-kpi-card__value">
              {sourceBreakdown.length || 1} nền tảng
            </strong>
          </div>
        </div>

        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon" style={{ background: '#059669' }}>
            <FireOutlined />
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="sugg-kpi-card__label">Ngành nhu cầu cao nhất</div>
            <strong
              className="sugg-kpi-card__value"
              style={{ fontSize: 16, display: 'block', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
              title={topIndustry?.category}
            >
              {topIndustry ? `${topIndustry.category} (${topIndustry.sharePercent}%)` : '—'}
            </strong>
          </div>
        </div>

        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon" style={{ background: '#d97706' }}>
            <RiseOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">Nhóm ngành tăng nóng</div>
            <strong className="sugg-kpi-card__value">{risingCount} ngành</strong>
          </div>
        </div>
      </div>

      {/* 2. Industry Distribution & Trend Analysis */}
      {categoryTrends.length > 0 && (
        <Card
          title={
            <Space>
              <BarChartOutlined style={{ color: '#2563eb' }} />
              <span>Số lượng &amp; Xu hướng tuyển dụng theo Ngành nghề (Chuẩn hóa TF-IDF)</span>
            </Space>
          }
          style={{ borderRadius: 14, minWidth: 0 }}
        >
          <div style={{ width: '100%', height: 320 }}>
            <ResponsiveContainer>
              <BarChart
                data={categoryTrends}
                layout="vertical"
                margin={{ top: 6, right: 28, left: 10, bottom: 6 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={140}
                  tick={{ fontSize: 11.5 }}
                  tickFormatter={(val: string) => (val.length > 20 ? `${val.slice(0, 19)}…` : val)}
                />
                <Tooltip
                  formatter={(value: number, name: string) =>
                    name === 'count' ? [`${value} tin`, 'Số tin tuyển dụng'] : [value, name]
                  }
                />
                <Bar dataKey="count" name="Số tin tuyển dụng" radius={[0, 6, 6, 0]}>
                  {categoryTrends.map((entry, idx) => (
                    <Cell
                      key={entry.category}
                      fill={INDUSTRY_COLORS[idx % INDUSTRY_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <Table<CategoryTrendRow>
            rowKey="category"
            size="small"
            pagination={false}
            scroll={{ x: 740 }}
            style={{ marginTop: 18 }}
            dataSource={categoryTrends}
            columns={[
              {
                title: 'Ngành nghề chuẩn hóa',
                dataIndex: 'category',
                render: (val: string) => <strong>{val}</strong>,
              },
              {
                title: 'Số lượng tin',
                dataIndex: 'count',
                width: 110,
                render: (v: number) => (
                  <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{v} tin</strong>
                ),
              },
              {
                title: 'Tỷ trọng nhu cầu',
                width: 170,
                render: (_, r) => (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Progress
                      percent={Math.min(100, Math.round(r.sharePercent))}
                      size="small"
                      showInfo={false}
                      style={{ flex: 1, margin: 0 }}
                    />
                    <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 12.5, width: 44 }}>
                      {r.sharePercent}%
                    </span>
                  </div>
                ),
              },
              {
                title: 'Đánh giá xu hướng',
                width: 170,
                render: (_, r) => {
                  const badge = TREND_BADGE[r.trend];
                  return (
                    <Space size={6}>
                      <Tag color={badge.color} icon={badge.icon} style={{ margin: 0 }}>
                        {badge.label}
                      </Tag>
                      {r.growthPercent !== 0 && (
                        <span
                          style={{
                            fontSize: 12,
                            fontVariantNumeric: 'tabular-nums',
                            color: r.growthPercent > 0 ? '#059669' : '#d97706',
                            fontWeight: 600,
                          }}
                        >
                          {r.growthPercent > 0 ? `+${r.growthPercent}%` : `${r.growthPercent}%`}
                        </span>
                      )}
                    </Space>
                  );
                },
              },
              {
                title: 'Kỹ năng nổi bật',
                render: (_, r) =>
                  r.topSkills && r.topSkills.length > 0 ? (
                    <Space size={[4, 4]} wrap>
                      {r.topSkills.map((sk) => (
                        <Tag key={sk} style={{ margin: 0 }}>
                          {sk}
                        </Tag>
                      ))}
                    </Space>
                  ) : (
                    <span style={{ color: '#94a3b8' }}>—</span>
                  ),
              },
            ]}
          />
        </Card>
      )}

      {/* 3. Guidance for Candidates & Employers + Source Breakdown */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
          gap: 24,
        }}
      >
        <Card
          title={
            <Space>
              <GlobalOutlined style={{ color: '#4f46e5' }} />
              <span>Đối chiếu theo trang web nguồn tham khảo</span>
            </Space>
          }
          style={{ borderRadius: 14, minWidth: 0 }}
        >
          {sourceBreakdown.length > 0 ? (
            <Table<SourceBreakdownRow>
              rowKey="source"
              size="small"
              pagination={false}
              scroll={{ x: 460 }}
              dataSource={sourceBreakdown}
              columns={[
                {
                  title: 'Nguồn tham khảo',
                  dataIndex: 'source',
                  render: (src: string) => (
                    <strong style={{ color: '#1d4ed8' }}>{src}</strong>
                  ),
                },
                {
                  title: 'Số tin',
                  dataIndex: 'count',
                  render: (v: number) => `${v} tin`,
                },
                {
                  title: 'Tỷ trọng',
                  dataIndex: 'sharePercent',
                  render: (v: number) => `${v}%`,
                },
                {
                  title: 'Ngành chủ đạo',
                  dataIndex: 'topCategory',
                  render: (cat: string) => <Tag color="blue">{cat}</Tag>,
                },
              ]}
            />
          ) : (
            <Empty description="Chưa có dữ liệu nguồn ngoài" />
          )}
        </Card>

        <Card
          title={
            <Space>
              <BulbOutlined style={{ color: '#d97706' }} />
              <span>Góc nhìn tham khảo cho Ứng viên &amp; Nhà tuyển dụng</span>
            </Space>
          }
          style={{ borderRadius: 14, minWidth: 0 }}
        >
          <div style={{ display: 'grid', gap: 14, fontSize: 13.5, lineHeight: 1.6, color: '#334155' }}>
            <div style={{ padding: 12, borderRadius: 10, background: '#eff6ff', border: '1px solid #bfdbfe' }}>
              <strong style={{ display: 'block', color: '#1e40af', marginBottom: 4 }}>
                Dành cho Ứng viên
              </strong>
              <span>
                Ngành <strong>{topIndustry?.category || 'Công nghệ thông tin'}</strong> đang dẫn đầu
                nhu cầu tuyển dụng ({topIndustry?.sharePercent ?? 0}% thị phần).
                {fastestGrowing
                  ? ` Nhóm đang tăng trưởng mạnh nhất là ${fastestGrowing.category}. `
                  : ' '}
                Hãy bổ sung các kỹ năng hot bên dưới vào CV và truy cập{' '}
                <Link href="/recommended" style={{ fontWeight: 600 }}>
                  Việc làm gợi ý
                </Link>{' '}
                để tăng điểm phù hợp.
              </span>
            </div>

            <div style={{ padding: 12, borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0' }}>
              <strong style={{ display: 'block', color: '#065f46', marginBottom: 4 }}>
                Dành cho Nhà tuyển dụng (SME)
              </strong>
              <span>
                Với các ngành có mật độ tin cao, doanh nghiệp nên tham chiếu{' '}
                <strong>Khoảng lương Trung vị</strong> ở bảng dưới để đặt đãi ngộ cạnh tranh và dùng{' '}
                <Link href="/employer/suggestions" style={{ fontWeight: 600 }}>
                  Gợi ý ứng viên 105đ
                </Link>{' '}
                để sàng lọc nhanh nhân sự phù hợp.
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* 4. Salary Benchmark */}
      <Card
        title="Mức lương Trung bình & Trung vị theo ngành (Đơn vị: Triệu VND · Chỉ tính tin công khai lương)"
        style={{ borderRadius: 14, minWidth: 0 }}
      >
        {salaryChartData.length > 0 ? (
          <div style={{ width: '100%', height: 350 }}>
            <ResponsiveContainer>
              <BarChart data={salaryChartData} margin={{ top: 12, right: 16, left: 24, bottom: 32 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="category"
                  interval={0}
                  angle={-18}
                  textAnchor="end"
                  height={68}
                  tickMargin={6}
                  tick={{ fontSize: 11 }}
                  tickFormatter={(val: string) =>
                    val.length > 16 ? `${val.slice(0, 15)}…` : val
                  }
                />
                <YAxis width={36} />
                <Tooltip />
                <Legend verticalAlign="top" height={44} wrapperStyle={{ paddingBottom: 10 }} />
                <Bar dataKey="avgSalary" name="Lương TB (Triệu)" fill="#2563eb" radius={[6, 6, 0, 0]} />
                <Bar
                  dataKey="medianSalary"
                  name="Trung vị (Triệu)"
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty description="Chưa có dữ liệu mức lương công khai" />
        )}

        <Table<SalaryByCategoryRow>
          rowKey="_id"
          size="small"
          pagination={false}
          scroll={{ x: 560 }}
          style={{ marginTop: 20 }}
          dataSource={data.salaryByCategory}
          columns={[
            { title: 'Ngành nghề', dataIndex: '_id' },
            {
              title: 'Khoảng lương TB',
              render: (_, r) => `${toTrieu(r.avgMin)} – ${toTrieu(r.avgMax)} triệu`,
            },
            {
              title: 'Khoảng lương Trung vị',
              render: (_, r) =>
                `${toTrieu(r.medianMin ?? r.avgMin)} – ${toTrieu(r.medianMax ?? r.avgMax)} triệu`,
            },
            { title: 'Số tin công khai lương', dataIndex: 'count' },
          ]}
        />
      </Card>

      {/* 5. Top Skills & Daily Posting Trend */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))',
          gap: 24,
        }}
      >
        <Card title="Top kỹ năng được tìm kiếm nhiều nhất" style={{ borderRadius: 14, minWidth: 0 }}>
          {data.hotSkills.length > 0 ? (
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={data.hotSkills.slice(0, 10)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="_id" width={115} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar
                    dataKey="count"
                    name="Số tin yêu cầu"
                    fill="#f59e0b"
                    radius={[0, 6, 6, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty />
          )}
        </Card>

        <Card title="Xu hướng số lượng tin tuyển dụng theo ngày" style={{ borderRadius: 14, minWidth: 0 }}>
          {data.demandTrend.length > 0 ? (
            <div style={{ width: '100%', height: 300 }}>
              <ResponsiveContainer>
                <LineChart data={data.demandTrend}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="_id" />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="count"
                    name="Số tin đăng"
                    stroke="#2563eb"
                    strokeWidth={2.5}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty />
          )}
        </Card>
      </div>
    </div>
  );
}
