'use client';

import Link from 'next/link';
import { Card, Empty, Progress, Space, Table, Tag, Tooltip as AntTooltip } from 'antd';
import {
  ArrowDownOutlined,
  ArrowUpOutlined,
  BarChartOutlined,
  BulbOutlined,
  CalendarOutlined,
  DatabaseOutlined,
  FireOutlined,
  GlobalOutlined,
  InfoCircleOutlined,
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
import { useLanguage } from '@/providers/LanguageProvider';
import { localizeCategoryName } from '@/lib/format';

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

const formatShortDate = (iso?: string) => (iso ? iso.slice(5).split('-').reverse().join('/') : '—');

const TREND_BADGE: Record<
  CategoryTrendRow['trend'],
  { color: string; label: string; icon: React.ReactNode }
> = {
  rising: { color: 'success', label: 'Tăng nóng', icon: <ArrowUpOutlined /> },
  stable: { color: 'processing', label: 'Ổn định', icon: <MinusOutlined /> },
  cooling: { color: 'warning', label: 'Hạ nhiệt', icon: <ArrowDownOutlined /> },
  insufficient: { color: 'default', label: 'Chưa đủ dữ liệu', icon: <InfoCircleOutlined /> },
};

export default function MarketInsightsCharts({ data }: { data: MarketOverview }) {
  const { lang, tr } = useLanguage();
  const trendLabelMap: Record<CategoryTrendRow['trend'], string> = {
    rising: tr('Tăng nóng', 'Rising'),
    stable: tr('Ổn định', 'Stable'),
    cooling: tr('Hạ nhiệt', 'Cooling'),
    insufficient: tr('Chưa đủ dữ liệu', 'Insufficient data'),
  };
  const categoryTrends = (data.categoryTrends || []).map((row) => ({
    ...row,
    category: localizeCategoryName(row.category, lang),
  }));
  const sourceBreakdown = (data.sourceBreakdown || []).map((row) => ({
    ...row,
    topCategory: localizeCategoryName(row.topCategory, lang),
  }));
  const comparisonWindow = data.comparisonWindow || null;
  const weeklyHistory = data.weeklyHistory || [];

  const totalAnalyzed =
    data.totalAnalyzedJobs ??
    categoryTrends.reduce((sum, r) => sum + r.count, 0) ??
    0;

  const topIndustry = categoryTrends[0] || null;
  const risingCount = categoryTrends.filter((c) => c.trend === 'rising').length;
  const fastestGrowing =
    [...categoryTrends]
      .filter((c) => c.trend === 'rising' && typeof c.shareDelta === 'number' && c.shareDelta > 0)
      .sort((a, b) => (b.shareDelta || 0) - (a.shareDelta || 0) || b.count - a.count)[0] || null;

  const salaryChartData = (data.salaryByCategory || []).map((row) => ({
    category: localizeCategoryName(row._id, lang),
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
            <div className="sugg-kpi-card__label">{tr('Tin tuyển dụng phân tích', 'Analyzed Job Postings')}</div>
            <strong className="sugg-kpi-card__value">
              {totalAnalyzed} {tr('tin', 'jobs')}
            </strong>
          </div>
        </div>

        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon" style={{ background: '#4f46e5' }}>
            <GlobalOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">{tr('Nguồn tham khảo công khai', 'Public Data Sources')}</div>
            <strong className="sugg-kpi-card__value">
              {sourceBreakdown.length || 1} {tr('nền tảng', 'platforms')}
            </strong>
          </div>
        </div>

        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon" style={{ background: '#059669' }}>
            <FireOutlined />
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="sugg-kpi-card__label">{tr('Ngành nhu cầu cao nhất', 'Top Demand Industry')}</div>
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
          <div style={{ minWidth: 0 }}>
            <div className="sugg-kpi-card__label">{tr('Nhóm ngành tăng nóng', 'Rising Industries')}</div>
            {comparisonWindow && !comparisonWindow.hasEnoughData ? (
              <>
                <strong className="sugg-kpi-card__value" style={{ fontSize: 16 }}>
                  {tr('Đang tích lũy', 'Collecting')}
                </strong>
                <div style={{ fontSize: 11.5, color: '#64748b' }}>
                  {tr(`Cần ≥10 tin/kỳ ${comparisonWindow.windowDays} ngày`, `Need ≥10 jobs per ${comparisonWindow.windowDays}d`)}
                </div>
              </>
            ) : (
              <strong className="sugg-kpi-card__value">
                {risingCount} {tr('ngành', 'industries')}
              </strong>
            )}
          </div>
        </div>
      </div>

      {/* 2. Industry Distribution & Trend Analysis */}
      {categoryTrends.length > 0 && (
        <Card
          title={
            <Space>
              <BarChartOutlined style={{ color: '#2563eb' }} />
              <span>
                {tr(
                  'Số lượng & Xu hướng tuyển dụng theo Ngành nghề',
                  'Job Demand & Industry Trends',
                )}
              </span>
            </Space>
          }
          style={{ borderRadius: 14, minWidth: 0 }}
        >
          {comparisonWindow && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '10px 14px',
                marginBottom: 16,
                borderRadius: 10,
                background: comparisonWindow.hasEnoughData ? '#f8fafc' : '#fffbeb',
                border: `1px solid ${comparisonWindow.hasEnoughData ? '#e2e8f0' : '#fde68a'}`,
                fontSize: 13,
                color: '#334155',
              }}
            >
              <Space size={6} wrap>
                <CalendarOutlined style={{ color: '#2563eb' }} />
                <span>
                  <strong>{tr('Kỳ so sánh:', 'Comparison window:')}</strong>{' '}
                  {tr(
                    `${comparisonWindow.windowDays} ngày gần nhất (${formatShortDate(comparisonWindow.currentStart)}–${formatShortDate(comparisonWindow.currentEnd)}: ${comparisonWindow.currentTotal} tin) vs ${comparisonWindow.windowDays} ngày trước đó (${formatShortDate(comparisonWindow.previousStart)}–${formatShortDate(comparisonWindow.previousEnd)}: ${comparisonWindow.previousTotal} tin)`,
                    `Last ${comparisonWindow.windowDays}d (${formatShortDate(comparisonWindow.currentStart)}–${formatShortDate(comparisonWindow.currentEnd)}: ${comparisonWindow.currentTotal} jobs) vs previous ${comparisonWindow.windowDays}d (${formatShortDate(comparisonWindow.previousStart)}–${formatShortDate(comparisonWindow.previousEnd)}: ${comparisonWindow.previousTotal} jobs)`,
                  )}
                </span>
              </Space>
              <Space size={6} wrap>
                {!comparisonWindow.hasEnoughData && (
                  <Tag color="warning" style={{ margin: 0 }}>
                    {tr(
                      `Kỳ trước mới có ${comparisonWindow.previousTotal}/10 tin tối thiểu — chưa kết luận tăng/giảm`,
                      `Previous window has ${comparisonWindow.previousTotal}/10 min jobs — trend withheld`,
                    )}
                  </Tag>
                )}
                {weeklyHistory.length > 0 && (
                  <Tag color="blue" style={{ margin: 0 }}>
                    {tr(
                      `Đã lưu ${weeklyHistory.length} snapshot tuần`,
                      `${weeklyHistory.length} weekly snapshot(s) saved`,
                    )}
                  </Tag>
                )}
              </Space>
            </div>
          )}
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
                  width={168}
                  tick={{ fontSize: 12 }}
                  tickFormatter={(val: string) => (val.length > 24 ? `${val.slice(0, 23)}…` : val)}
                />
                <Tooltip
                  formatter={(value: number, name: string) =>
                    name === 'count'
                      ? [`${value} ${tr('tin', 'jobs')}`, tr('Số tin tuyển dụng', 'Job count')]
                      : [value, name]
                  }
                />
                <Bar
                  dataKey="count"
                  name={tr('Số tin tuyển dụng', 'Job count')}
                  radius={[0, 6, 6, 0]}
                  isAnimationActive={false}
                >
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
                title: tr('Ngành nghề chuẩn hóa', 'Standardized Industry'),
                dataIndex: 'category',
                render: (val: string) => <strong>{val}</strong>,
              },
              {
                title: tr('Số lượng tin', 'Job Count'),
                dataIndex: 'count',
                width: 110,
                render: (v: number) => (
                  <strong style={{ fontVariantNumeric: 'tabular-nums' }}>
                    {v} {tr('tin', 'jobs')}
                  </strong>
                ),
              },
              {
                title: tr('Tỷ trọng nhu cầu', 'Demand Share'),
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
                title: (
                  <Space size={4}>
                    <span>{tr('Đánh giá xu hướng', 'Trend Assessment')}</span>
                    <AntTooltip
                      title={tr(
                        'So sánh chênh lệch điểm phần trăm thị phần (đ%) giữa 14 ngày gần nhất và 14 ngày trước đó, kết hợp hệ số góc OLS theo tỷ trọng ngày (ngưỡng ±2 đ%).',
                        'Compares percentage-point share change (pp) between the last 14d and previous 14d, combined with daily share OLS slope (±2 pp threshold).',
                      )}
                    >
                      <InfoCircleOutlined style={{ color: '#64748b', cursor: 'help' }} />
                    </AntTooltip>
                  </Space>
                ),
                width: 215,
                render: (_, r) => {
                  const badge = TREND_BADGE[r.trend] || TREND_BADGE.insufficient;
                  const unitPp = tr('đ%', 'pp');
                  const deltaText =
                    typeof r.shareDelta === 'number'
                      ? `${r.shareDelta > 0 ? `+${r.shareDelta}` : r.shareDelta} ${unitPp}`
                      : tr('Chưa đủ dữ liệu', 'Insufficient data');
                  const tooltipText = tr(
                    `14 ngày gần nhất: ${r.currentCount ?? 0} tin (${r.currentSharePercent ?? '—'}%) · 14 ngày trước: ${r.previousCount ?? 0} tin (${r.previousSharePercent ?? '—'}%) · Chênh lệch: ${deltaText} · OLS slope: ${r.trendSlope}`,
                    `Last 14d: ${r.currentCount ?? 0} jobs (${r.currentSharePercent ?? '—'}%) · Prev 14d: ${r.previousCount ?? 0} jobs (${r.previousSharePercent ?? '—'}%) · Delta: ${deltaText} · OLS slope: ${r.trendSlope}`,
                  );
                  return (
                    <AntTooltip title={tooltipText}>
                      <Space size={6}>
                        <Tag color={badge.color} icon={badge.icon} style={{ margin: 0 }}>
                          {trendLabelMap[r.trend] || badge.label}
                        </Tag>
                        {r.trend !== 'insufficient' &&
                          typeof r.shareDelta === 'number' &&
                          r.shareDelta !== 0 && (
                            <span
                              style={{
                                fontSize: 12,
                                fontVariantNumeric: 'tabular-nums',
                                color: r.shareDelta > 0 ? '#059669' : '#d97706',
                                fontWeight: 600,
                              }}
                            >
                              {r.shareDelta > 0 ? `+${r.shareDelta} ${unitPp}` : `${r.shareDelta} ${unitPp}`}
                            </span>
                          )}
                      </Space>
                    </AntTooltip>
                  );
                },
              },
              {
                title: tr('Kỹ năng nổi bật', 'Top Skills'),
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
              <span>{tr('Đối chiếu theo trang web nguồn tham khảo', 'Breakdown by Public Source')}</span>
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
                  title: tr('Nguồn tham khảo', 'Source'),
                  dataIndex: 'source',
                  render: (src: string) => (
                    <strong style={{ color: '#1d4ed8' }}>{src}</strong>
                  ),
                },
                {
                  title: tr('Số tin', 'Count'),
                  dataIndex: 'count',
                  render: (v: number) => `${v} ${tr('tin', 'jobs')}`,
                },
                {
                  title: tr('Tỷ trọng', 'Share'),
                  dataIndex: 'sharePercent',
                  render: (v: number) => `${v}%`,
                },
                {
                  title: tr('Ngành chủ đạo', 'Top Industry'),
                  dataIndex: 'topCategory',
                  render: (cat: string) => <Tag color="blue">{cat}</Tag>,
                },
              ]}
            />
          ) : (
            <Empty description={tr('Chưa có dữ liệu nguồn ngoài', 'No external source data yet')} />
          )}
        </Card>

        <Card
          title={
            <Space>
              <BulbOutlined style={{ color: '#d97706' }} />
              <span>
                {tr(
                  'Góc nhìn tham khảo cho Ứng viên & Nhà tuyển dụng',
                  'Actionable Insights for Candidates & Employers',
                )}
              </span>
            </Space>
          }
          style={{ borderRadius: 14, minWidth: 0 }}
        >
          <div style={{ display: 'grid', gap: 14, fontSize: 13.5, lineHeight: 1.6, color: '#334155' }}>
            <div style={{ padding: 12, borderRadius: 10, background: '#eff6ff', border: '1px solid #bfdbfe' }}>
              <strong style={{ display: 'block', color: '#1e40af', marginBottom: 4 }}>
                {tr('Dành cho Ứng viên', 'For Candidates')}
              </strong>
              <span>
                {tr(
                  `Ngành ${topIndustry?.category || 'Công nghệ thông tin'} đang dẫn đầu nhu cầu tuyển dụng (${topIndustry?.sharePercent ?? 0}% thị phần).`,
                  `${topIndustry?.category || 'Information Technology'} leads hiring demand (${topIndustry?.sharePercent ?? 0}% share).`,
                )}
                {fastestGrowing && typeof fastestGrowing.shareDelta === 'number'
                  ? tr(
                      ` Nhóm tăng tỷ trọng mạnh nhất là ${fastestGrowing.category} (+${fastestGrowing.shareDelta} đ%). `,
                      ` Fastest-growing share: ${fastestGrowing.category} (+${fastestGrowing.shareDelta} pp). `,
                    )
                  : ' '}
                {tr('Hãy bổ sung các kỹ năng hot bên dưới vào CV và truy cập ', 'Add trending skills below to your CV and visit ')}
                <Link href="/recommended" style={{ fontWeight: 600 }}>
                  {tr('Việc làm gợi ý', 'Recommended Jobs')}
                </Link>{' '}
                {tr('để tăng điểm phù hợp.', 'to boost your match score.')}
              </span>
            </div>

            <div style={{ padding: 12, borderRadius: 10, background: '#ecfdf5', border: '1px solid #a7f3d0' }}>
              <strong style={{ display: 'block', color: '#065f46', marginBottom: 4 }}>
                {tr('Dành cho Nhà tuyển dụng (SME)', 'For SME Employers')}
              </strong>
              <span>
                {tr(
                  'Với các ngành có mật độ tin cao, doanh nghiệp nên tham chiếu ',
                  'In competitive sectors, benchmark against the ',
                )}
                <strong>{tr('Khoảng lương Trung vị', 'Median Salary Range')}</strong>{' '}
                {tr('ở bảng dưới để đặt đãi ngộ cạnh tranh và dùng ', 'below for competitive offers, and use ')}
                <Link href="/employer/suggestions" style={{ fontWeight: 600 }}>
                  {tr('Gợi ý ứng viên 105đ', '105-pt Candidate Match')}
                </Link>{' '}
                {tr('để sàng lọc nhanh nhân sự phù hợp.', 'to shortlist qualified applicants quickly.')}
              </span>
            </div>
          </div>
        </Card>
      </div>

      {/* 4. Salary Benchmark */}
      <Card
        title={tr(
          'Mức lương Trung bình & Trung vị theo ngành (Đơn vị: Triệu VND · Chỉ tính tin công khai lương)',
          'Average & Median Salary by Industry (Million VND · Disclosed salaries only)',
        )}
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
                <Bar
                  dataKey="avgSalary"
                  name={tr('Lương TB (Triệu)', 'Avg Salary (M)')}
                  fill="#2563eb"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="medianSalary"
                  name={tr('Trung vị (Triệu)', 'Median (M)')}
                  fill="#10b981"
                  radius={[6, 6, 0, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <Empty description={tr('Chưa có dữ liệu mức lương công khai', 'No disclosed salary data')} />
        )}

        <Table<SalaryByCategoryRow>
          rowKey="_id"
          size="small"
          pagination={false}
          scroll={{ x: 560 }}
          style={{ marginTop: 20 }}
          dataSource={data.salaryByCategory}
          columns={[
            {
              title: tr('Ngành nghề', 'Industry'),
              dataIndex: '_id',
              render: (v: string) => localizeCategoryName(v, lang),
            },
            {
              title: tr('Khoảng lương TB', 'Avg Range'),
              render: (_, r) => `${toTrieu(r.avgMin)} – ${toTrieu(r.avgMax)} ${tr('triệu', 'M')}`,
            },
            {
              title: tr('Khoảng lương Trung vị', 'Median Range'),
              render: (_, r) =>
                `${toTrieu(r.medianMin ?? r.avgMin)} – ${toTrieu(r.medianMax ?? r.avgMax)} ${tr('triệu', 'M')}`,
            },
            { title: tr('Số tin công khai lương', 'Disclosed Jobs'), dataIndex: 'count' },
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
        <Card
          title={tr('Top kỹ năng được tìm kiếm nhiều nhất', 'Most In-Demand Skills')}
          style={{ borderRadius: 14, minWidth: 0 }}
        >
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
                    name={tr('Số tin yêu cầu', 'Job mentions')}
                    fill="#f59e0b"
                    radius={[0, 6, 6, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty />
          )}
        </Card>

        <Card
          title={tr('Xu hướng số lượng tin tuyển dụng theo ngày', 'Daily Job Posting Volume')}
          style={{ borderRadius: 14, minWidth: 0 }}
        >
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
                    name={tr('Số tin đăng', 'Job postings')}
                    stroke="#2563eb"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#2563eb' }}
                    activeDot={{ r: 6 }}
                    isAnimationActive={false}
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
