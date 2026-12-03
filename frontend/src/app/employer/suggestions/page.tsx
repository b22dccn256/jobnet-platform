'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Alert,
  Button,
  Card,
  Empty,
  Select,
  Skeleton,
  Space,
  Tag,
  Tooltip,
  message,
} from 'antd';
import {
  ArrowRightOutlined,
  DownOutlined,
  LockOutlined,
  PercentageOutlined,
  ReloadOutlined,
  SlidersOutlined,
  TeamOutlined,
  UpOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import EmployerNav from '@/components/employer/EmployerNav';
import CandidateOverviewModal from '@/components/employer/CandidateOverviewModal';
import ScoringWeightStudioDrawer from '@/components/employer/ScoringWeightStudioDrawer';
import SmartAvatar from '@/components/common/SmartAvatar';
import { getErrorMessage } from '@/lib/error';
import { formatSalary, getWorkModeLabel } from '@/lib/format';
import { useLanguage } from '@/providers/LanguageProvider';
import {
  CRITERIA_META,
  DEFAULT_WEIGHTS,
  normalizeWeightsTo105,
  TOTAL_SCORE_CAP,
} from '@/lib/scoring-weights';
import { employerService } from '@/services/employer.service';
import { jobsService } from '@/services/jobs.service';
import type { CandidateRecommendationItem, ScoreBreakdown } from '@/types';

function buildMatchReasons(
  item: CandidateRecommendationItem,
  weights: ScoreBreakdown,
  tr: (vi: string, en: string) => string,
): string[] {
  const b = item.breakdown;
  const pt = tr('đ', 'pt');
  const reasons: string[] = [];

  if (weights.skills > 0 && b.skills >= Math.ceil(weights.skills * 0.55)) {
    reasons.push(
      tr(
        `Khớp kỹ năng chuyên môn cao (${b.skills}/${weights.skills}đ)`,
        `Strong skill match (${b.skills}/${weights.skills}${pt})`,
      ),
    );
  } else if (weights.skills > 0 && b.skills > 0) {
    reasons.push(
      tr(
        `Có kỹ năng liên quan (${b.skills}/${weights.skills}đ)`,
        `Relevant skills (${b.skills}/${weights.skills}${pt})`,
      ),
    );
  }

  if (weights.experience > 0 && b.experience >= Math.ceil(weights.experience * 0.6)) {
    reasons.push(
      tr(
        `Kinh nghiệm thực tế vững (${b.experience}/${weights.experience}đ)`,
        `Solid work experience (${b.experience}/${weights.experience}${pt})`,
      ),
    );
  }

  if (weights.projects > 0 && b.projects >= Math.ceil(weights.projects * 0.6)) {
    reasons.push(
      tr(
        `Dự án thực chiến nổi bật (${b.projects}/${weights.projects}đ)`,
        `Relevant hands-on projects (${b.projects}/${weights.projects}${pt})`,
      ),
    );
  }

  if (weights.level > 0 && b.level >= Math.ceil(weights.level * 0.7)) {
    reasons.push(
      tr(
        `Đúng cấp bậc tuyển dụng (${b.level}/${weights.level}đ)`,
        `Level match (${b.level}/${weights.level}${pt})`,
      ),
    );
  }

  if (weights.salary > 0 && b.salary >= Math.ceil(weights.salary * 0.8)) {
    reasons.push(
      tr(
        `Lương kỳ vọng trong ngân sách (${b.salary}/${weights.salary}đ)`,
        `Salary within budget (${b.salary}/${weights.salary}${pt})`,
      ),
    );
  }

  if (weights.location > 0 && b.location >= Math.ceil(weights.location * 0.8)) {
    reasons.push(
      tr(
        `Phù hợp khu vực / hình thức làm việc (${b.location}/${weights.location}đ)`,
        `Location / mode fit (${b.location}/${weights.location}${pt})`,
      ),
    );
  }

  if (reasons.length === 0) {
    reasons.push(
      tr(
        `Tổng điểm đánh giá hồ sơ: ${item.totalScore}/${item.maxScore}đ`,
        `Overall profile score: ${item.totalScore}/${item.maxScore}${pt}`,
      ),
    );
  }
  return reasons.slice(0, 4);
}

export default function EmployerSuggestionsPage() {
  const { lang, tr } = useLanguage();
  const isEn = lang === 'EN';
  const ptUnit = tr('đ', 'pt');
  const queryClient = useQueryClient();
  const [jobId, setJobId] = useState<string | undefined>(undefined);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [studioOpen, setStudioOpen] = useState(false);
  const [expandedBreakdowns, setExpandedBreakdowns] = useState<Record<string, boolean>>({});

  const { data: myJobs } = useQuery({
    queryKey: ['myEmployerJobs'],
    queryFn: () => jobsService.getMyJobs({ limit: 50 }),
  });

  useEffect(() => {
    if (!jobId && myJobs?.items && myJobs.items.length > 0) {
      setJobId(myJobs.items[0]._id);
    }
  }, [jobId, myJobs]);

  const activeJob = useMemo(
    () => (myJobs?.items || []).find((j) => j._id === jobId) || null,
    [myJobs, jobId],
  );

  const { data, isLoading, error } = useQuery({
    queryKey: ['recommendedCandidates', jobId],
    queryFn: () => employerService.getRecommendedCandidates(jobId!, { limit: 20 }),
    enabled: Boolean(jobId),
    retry: false,
  });

  const activeWeights = useMemo(
    () => (data?.weights ? normalizeWeightsTo105(data.weights) : DEFAULT_WEIGHTS),
    [data?.weights],
  );
  const activeMaxScore = data?.maxScore ?? TOTAL_SCORE_CAP;
  const canCustomize = Boolean(data?.canCustomizeWeights);
  const isCustomApplied = Boolean(data?.isCustomApplied);

  const weightsMutation = useMutation({
    mutationFn: (payload: Partial<ScoreBreakdown> & { reset?: boolean }) =>
      employerService.updateJobScoringWeights(jobId!, payload),
    onSuccess: (res, vars) => {
      queryClient.setQueryData(['recommendedCandidates', jobId], res);
      queryClient.invalidateQueries({ queryKey: ['myEmployerJobs'] });
      message.success(
        vars.reset
          ? tr('Đã khôi phục bộ trọng số mặc định (105đ)', 'Restored default 105pt weights')
          : tr('Đã áp dụng phân bổ 105đ mới và chấm lại ứng viên', 'Applied new 105pt weights and re-scored candidates'),
      );
      setStudioOpen(false);
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể lưu cấu hình trọng số', 'Could not save weight configuration'))),
  });

  const avgMatch = useMemo(() => {
    const items = data?.items || [];
    if (items.length === 0) return 0;
    return Math.round(items.reduce((acc, cur) => acc + cur.percent, 0) / items.length);
  }, [data?.items]);

  const toggleCandidateBreakdown = (id: string) => {
    setExpandedBreakdowns((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="container section">
      <EmployerNav />

      <div className="section__head" style={{ marginBottom: 18 }}>
        <div>
          <h1 className="section__title">{tr('Gợi ý ứng viên theo công việc', 'Candidate Suggestions by Job')}</h1>
          <p className="section__subtitle">
            {tr(
              'Đối sánh tự động theo 9 tiêu chí năng lực trên thang chuẩn cố định 105 điểm',
              'Automated matching across 9 competency criteria on a fixed 105-point scale',
            )}
          </p>
        </div>

        <Select
          size="large"
          placeholder={tr('Chọn một tin tuyển dụng...', 'Select a job posting...')}
          style={{ minWidth: 280 }}
          value={jobId}
          onChange={(v) => setJobId(v)}
          options={(myJobs?.items || []).map((j) => ({ value: j._id, label: j.title }))}
        />
      </div>

      <div className="sugg-kpi-grid">
        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon">
            <UserSwitchOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">{tr('Vị trí đang tuyển', 'Open positions')}</div>
            <strong className="sugg-kpi-card__value">{myJobs?.total ?? 0}</strong>
          </div>
        </div>
        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon">
            <TeamOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">{tr('Ứng viên phù hợp', 'Matched candidates')}</div>
            <strong className="sugg-kpi-card__value">{data?.items?.length ?? 0}</strong>
          </div>
        </div>
        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon">
            <PercentageOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">{tr('Độ match trung bình', 'Average match')}</div>
            <strong className="sugg-kpi-card__value">{avgMatch}%</strong>
          </div>
        </div>
      </div>

      {!jobId ? (
        <Card style={{ borderRadius: 14 }}>
          <Empty description={tr('Hãy tạo hoặc chọn một tin tuyển dụng để xem danh sách ứng viên phù hợp', 'Create or select a job posting to see matched candidates')} />
        </Card>
      ) : error ? (
        <Alert
          type="warning"
          showIcon
          message={tr('Tính năng Gợi ý ứng viên thông minh (từ Gói Tăng Tốc & Doanh Nghiệp Pro)', 'Smart Candidate Matching (Growth & Enterprise Pro plans)')}
          description={getErrorMessage(
            error,
            tr(
              'Vui lòng nâng cấp lên Gói Tăng Tốc Tuyển Dụng (105đ chuẩn) hoặc Gói Doanh Nghiệp Pro (tùy chỉnh 9 tiêu chí) để mở khóa.',
              'Upgrade to the Growth Plan (standard 105pt) or Enterprise Pro Plan (custom 9-criteria) to unlock.',
            ),
          )}
          action={
            <Link href="/employer/upgrade">
              <Button type="primary">{tr('Nâng cấp ngay', 'Upgrade now')}</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Weight Matrix Spectrum Card */}
          <section className="weight-matrix" aria-label={tr('Ma trận trọng số 9 tiêu chí', '9-criteria weight matrix')}>
            <div className="weight-matrix__head">
              <div>
                <div className="weight-matrix__title-row">
                  <h2 className="weight-matrix__title">{tr('Ma trận trọng số 9 tiêu chí', '9-Criteria Weight Matrix')}</h2>
                  {isCustomApplied ? (
                    <Tag color="purple" style={{ margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                      {tr('Tùy chỉnh', 'Custom')} · {tr('Tổng', 'Total')} {activeMaxScore}{ptUnit}
                    </Tag>
                  ) : (
                    <Tag color="blue" style={{ margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                      {tr('Mặc định', 'Default')} · {tr('Tổng', 'Total')} {activeMaxScore}{ptUnit}
                    </Tag>
                  )}
                </div>
                <p className="weight-matrix__desc">
                  {canCustomize
                    ? tr(
                        'Tự do tăng/giảm từng tiêu chí theo nhu cầu vị trí tuyển dụng (tổng 9 đầu điểm giữ cố định đúng 105đ khi lưu).',
                        'Freely adjust each criterion for the role (total across all 9 criteria stays fixed at 105pt).',
                      )
                    : tr(
                        'Đang chấm theo bộ trọng số chuẩn 105đ. Nâng cấp Gói Doanh Nghiệp Pro để tùy biến tỷ trọng 9 tiêu chí.',
                        'Scoring with standard 105pt weights. Upgrade to Enterprise Pro to customize the 9-criteria weights.',
                      )}
                </p>
              </div>

              <Space wrap>
                {canCustomize && isCustomApplied && (
                  <Button
                    icon={<ReloadOutlined />}
                    loading={weightsMutation.isPending}
                    onClick={() => weightsMutation.mutate({ reset: true })}
                  >
                    {tr('Khôi phục mặc định', 'Reset to default')}
                  </Button>
                )}
                <Button
                  type={canCustomize ? 'primary' : 'default'}
                  icon={canCustomize ? <SlidersOutlined /> : <LockOutlined />}
                  onClick={() => setStudioOpen(true)}
                >
                  {canCustomize
                    ? tr('Tùy chỉnh đầu điểm', 'Customize weights')
                    : tr('Tùy chỉnh đầu điểm (Gói Pro)', 'Customize weights (Pro)')}
                </Button>
              </Space>
            </div>

            <div className="weight-spectrum" role="img" aria-label={tr('Phân bổ tỷ trọng 9 tiêu chí', '9-criteria weight distribution')}>
              {CRITERIA_META.filter((m) => (activeWeights[m.key] || 0) > 0).map((m) => {
                const pts = activeWeights[m.key] || 0;
                const pct = activeMaxScore > 0 ? Math.round((pts / activeMaxScore) * 100) : 0;
                const mLabel = isEn ? m.labelEn : m.label;
                return (
                  <Tooltip
                    key={m.key}
                    title={`${mLabel}: ${pts}${ptUnit} (${pct}% ${tr('trên 105đ', 'of 105pt')})`}
                    mouseEnterDelay={0.1}
                  >
                    <div
                      className="weight-spectrum__seg"
                      style={{
                        flexGrow: pts,
                        backgroundColor: m.color,
                      }}
                    />
                  </Tooltip>
                );
              })}
            </div>

            <div className="weight-legend">
              {CRITERIA_META.map((m) => {
                const pts = activeWeights[m.key] ?? 0;
                const diff = pts - DEFAULT_WEIGHTS[m.key];
                const mLabel = isEn ? m.labelEn : m.label;
                return (
                  <span
                    key={m.key}
                    className={`weight-legend__item${pts === 0 ? ' is-muted' : ''}`}
                  >
                    <i className="weight-legend__dot" style={{ backgroundColor: m.color }} />
                    <span>{mLabel}:</span>
                    <strong>{pts}{ptUnit}</strong>
                    {isCustomApplied && diff !== 0 && (
                      <em className={`weight-legend__diff ${diff > 0 ? 'is-pos' : 'is-neg'}`}>
                        ({diff > 0 ? `+${diff}` : diff})
                      </em>
                    )}
                  </span>
                );
              })}
            </div>
          </section>

          {/* Candidate Results Card */}
          <div className="cv-card">
            {activeJob && (
              <div className="sugg-job-banner">
                <div>
                  <h2 style={{ margin: '0 0 4px', fontSize: 18 }}>{activeJob.title}</h2>
                  <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>
                    {activeJob.location || tr('Toàn quốc', 'Nationwide')} ·{' '}
                    {getWorkModeLabel(activeJob.workMode, lang)} ·{' '}
                    {formatSalary(activeJob.salaryMin, activeJob.salaryMax, lang)}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Tag color="success">{data?.items?.length || 0} {tr('ứng viên', 'candidates')}</Tag>
                  <Tag color="processing">{avgMatch}% {tr('match TB', 'avg match')}</Tag>
                </div>
              </div>
            )}

            <h3 style={{ margin: '18px 0 14px', fontSize: 16 }}>
              {tr('Ứng viên gợi ý hàng đầu', 'Top Recommended Candidates')}
            </h3>

            {isLoading ? (
              <Skeleton active avatar paragraph={{ rows: 4 }} />
            ) : data?.items && data.items.length > 0 ? (
              <div style={{ display: 'grid', gap: 16 }}>
                {data.items.map((item) => {
                  const cand = item.candidate;
                  const name = cand.fullName || cand.email;
                  const reasons = buildMatchReasons(item, activeWeights, tr);
                  const isExpanded = Boolean(expandedBreakdowns[cand._id]);

                  return (
                    <div key={cand._id} className="sugg-cand-card">
                      <div className="sugg-cand-card__head">
                        <div style={{ display: 'flex', gap: 12, alignItems: 'center', minWidth: 0 }}>
                          <SmartAvatar
                            src={cand.avatar}
                            name={name}
                            className="emp-cand-card__avatar"
                          />
                          <div>
                            <strong style={{ fontSize: 16 }}>{name}</strong>
                            <div style={{ fontSize: 13, color: '#2563eb', fontWeight: 500 }}>
                              {cand.desiredTitle || tr('Ứng viên', 'Candidate')}
                            </div>
                          </div>
                        </div>

                        <span className="sugg-match-pill">
                          ↗ {item.percent}% match ({item.totalScore}/{item.maxScore}{ptUnit})
                        </span>
                      </div>

                      <div className="sugg-reasons-box">
                        <div className="sugg-reasons-box__title">{tr('Điểm mạnh nổi bật:', 'Key strengths:')}</div>
                        <div className="sugg-reasons-box__grid">
                          {reasons.map((r) => (
                            <div key={r} className="sugg-reason-item">
                              <span className="sugg-reason-dot" />
                              <span>{r}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="sugg-breakdown-grid">
                          {CRITERIA_META.map((m) => {
                            const maxPts = activeWeights[m.key] ?? 0;
                            const gotPts = item.breakdown[m.key] ?? 0;
                            const fillRatio =
                              maxPts > 0 ? Math.min(1, Math.max(0, gotPts / maxPts)) : 0;
                            return (
                              <div
                                key={m.key}
                                className={`sugg-breakdown-cell${maxPts === 0 ? ' is-skipped' : ''}`}
                              >
                                <div className="sugg-breakdown-cell__top">
                                  <span>{isEn ? m.labelEn : m.label}</span>
                                  <strong>
                                    {maxPts === 0 ? tr('Bỏ qua', 'Skipped') : `${gotPts}/${maxPts}${ptUnit}`}
                                  </strong>
                                </div>
                                <div className="sugg-breakdown-cell__track">
                                  <div
                                    className="sugg-breakdown-cell__fill"
                                    style={{
                                      transform: `scaleX(${fillRatio})`,
                                      backgroundColor: m.color,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="sugg-cand-card__foot">
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {(cand.skills || []).slice(0, 6).map((skill) => (
                            <span key={skill} className="skill-chip">
                              {skill}
                            </span>
                          ))}
                        </div>

                        <Space wrap>
                          <Button
                            size="small"
                            type="text"
                            icon={isExpanded ? <UpOutlined /> : <DownOutlined />}
                            onClick={() => toggleCandidateBreakdown(cand._id)}
                          >
                            {isExpanded
                              ? tr('Thu gọn đầu điểm', 'Hide breakdown')
                              : tr('Chi tiết 9 tiêu chí', '9-criteria breakdown')}
                          </Button>
                          <Button
                            type="primary"
                            ghost
                            onClick={() => setSelectedCandidateId(cand._id)}
                          >
                            {tr('Xem hồ sơ', 'View profile')} <ArrowRightOutlined />
                          </Button>
                        </Space>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <Empty description={tr('Chưa tìm thấy ứng viên phù hợp với tin này', 'No matching candidates found for this job')} />
            )}
          </div>
        </>
      )}

      <ScoringWeightStudioDrawer
        open={studioOpen}
        canCustomize={canCustomize}
        submitting={weightsMutation.isPending}
        jobTitle={activeJob?.title}
        activeWeights={activeWeights}
        onClose={() => setStudioOpen(false)}
        onApply={(weights) => weightsMutation.mutate(weights)}
      />

      <CandidateOverviewModal
        candidateId={selectedCandidateId}
        onClose={() => setSelectedCandidateId(null)}
      />
    </div>
  );
}
