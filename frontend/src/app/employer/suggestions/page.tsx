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
import { formatSalary, WORK_MODE_LABEL } from '@/lib/format';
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
): string[] {
  const b = item.breakdown;
  const reasons: string[] = [];

  if (weights.skills > 0 && b.skills >= Math.ceil(weights.skills * 0.55)) {
    reasons.push(`Khớp kỹ năng chuyên môn cao (${b.skills}/${weights.skills}đ)`);
  } else if (weights.skills > 0 && b.skills > 0) {
    reasons.push(`Có kỹ năng liên quan (${b.skills}/${weights.skills}đ)`);
  }

  if (weights.experience > 0 && b.experience >= Math.ceil(weights.experience * 0.6)) {
    reasons.push(`Kinh nghiệm thực tế vững (${b.experience}/${weights.experience}đ)`);
  }

  if (weights.projects > 0 && b.projects >= Math.ceil(weights.projects * 0.6)) {
    reasons.push(`Dự án thực chiến nổi bật (${b.projects}/${weights.projects}đ)`);
  }

  if (weights.level > 0 && b.level >= Math.ceil(weights.level * 0.7)) {
    reasons.push(`Đúng cấp bậc tuyển dụng (${b.level}/${weights.level}đ)`);
  }

  if (weights.salary > 0 && b.salary >= Math.ceil(weights.salary * 0.8)) {
    reasons.push(`Lương kỳ vọng trong ngân sách (${b.salary}/${weights.salary}đ)`);
  }

  if (weights.location > 0 && b.location >= Math.ceil(weights.location * 0.8)) {
    reasons.push(`Phù hợp khu vực / hình thức làm việc (${b.location}/${weights.location}đ)`);
  }

  if (reasons.length === 0) {
    reasons.push(`Tổng điểm đánh giá hồ sơ: ${item.totalScore}/${item.maxScore}đ`);
  }
  return reasons.slice(0, 4);
}

export default function EmployerSuggestionsPage() {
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
          ? 'Đã khôi phục bộ trọng số mặc định (105đ)'
          : 'Đã áp dụng phân bổ 105đ mới và chấm lại ứng viên',
      );
      setStudioOpen(false);
    },
    onError: (err) => message.error(getErrorMessage(err, 'Không thể lưu cấu hình trọng số')),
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
          <h1 className="section__title">Gợi ý ứng viên theo công việc</h1>
          <p className="section__subtitle">
            Đối sánh tự động theo 9 tiêu chí năng lực trên thang chuẩn cố định 105 điểm
          </p>
        </div>

        <Select
          size="large"
          placeholder="Chọn một tin tuyển dụng..."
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
            <div className="sugg-kpi-card__label">Vị trí đang tuyển</div>
            <strong className="sugg-kpi-card__value">{myJobs?.total ?? 0}</strong>
          </div>
        </div>
        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon">
            <TeamOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">Ứng viên phù hợp</div>
            <strong className="sugg-kpi-card__value">{data?.items?.length ?? 0}</strong>
          </div>
        </div>
        <div className="sugg-kpi-card">
          <span className="sugg-kpi-card__icon">
            <PercentageOutlined />
          </span>
          <div>
            <div className="sugg-kpi-card__label">Độ match trung bình</div>
            <strong className="sugg-kpi-card__value">{avgMatch}%</strong>
          </div>
        </div>
      </div>

      {!jobId ? (
        <Card style={{ borderRadius: 14 }}>
          <Empty description="Hãy tạo hoặc chọn một tin tuyển dụng để xem danh sách ứng viên phù hợp" />
        </Card>
      ) : error ? (
        <Alert
          type="warning"
          showIcon
          message="Tính năng Gợi ý ứng viên thông minh (từ Gói Tăng Tốc & Doanh Nghiệp Pro)"
          description={getErrorMessage(
            error,
            'Vui lòng nâng cấp lên Gói Tăng Tốc Tuyển Dụng (105đ chuẩn) hoặc Gói Doanh Nghiệp Pro (tùy chỉnh 9 tiêu chí) để mở khóa.',
          )}
          action={
            <Link href="/employer/upgrade">
              <Button type="primary">Nâng cấp ngay</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Weight Matrix Spectrum Card */}
          <section className="weight-matrix" aria-label="Ma trận trọng số 9 tiêu chí">
            <div className="weight-matrix__head">
              <div>
                <div className="weight-matrix__title-row">
                  <h2 className="weight-matrix__title">Ma trận trọng số 9 tiêu chí</h2>
                  {isCustomApplied ? (
                    <Tag color="purple" style={{ margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                      Tùy chỉnh · Tổng {activeMaxScore}đ
                    </Tag>
                  ) : (
                    <Tag color="blue" style={{ margin: 0, fontVariantNumeric: 'tabular-nums' }}>
                      Mặc định · Tổng {activeMaxScore}đ
                    </Tag>
                  )}
                </div>
                <p className="weight-matrix__desc">
                  {canCustomize
                    ? 'Tự do tăng/giảm từng tiêu chí theo nhu cầu vị trí tuyển dụng (tổng 9 đầu điểm giữ cố định đúng 105đ khi lưu).'
                    : 'Đang chấm theo bộ trọng số chuẩn 105đ. Nâng cấp Gói Doanh Nghiệp Pro để tùy biến tỷ trọng 9 tiêu chí.'}
                </p>
              </div>

              <Space wrap>
                {canCustomize && isCustomApplied && (
                  <Button
                    icon={<ReloadOutlined />}
                    loading={weightsMutation.isPending}
                    onClick={() => weightsMutation.mutate({ reset: true })}
                  >
                    Khôi phục mặc định
                  </Button>
                )}
                <Button
                  type={canCustomize ? 'primary' : 'default'}
                  icon={canCustomize ? <SlidersOutlined /> : <LockOutlined />}
                  onClick={() => setStudioOpen(true)}
                >
                  {canCustomize ? 'Tùy chỉnh đầu điểm' : 'Tùy chỉnh đầu điểm (Gói Pro)'}
                </Button>
              </Space>
            </div>

            <div className="weight-spectrum" role="img" aria-label="Phân bổ tỷ trọng 9 tiêu chí">
              {CRITERIA_META.filter((m) => (activeWeights[m.key] || 0) > 0).map((m) => {
                const pts = activeWeights[m.key] || 0;
                const pct = activeMaxScore > 0 ? Math.round((pts / activeMaxScore) * 100) : 0;
                return (
                  <Tooltip
                    key={m.key}
                    title={`${m.label}: ${pts}đ (${pct}% trên 105đ)`}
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
                return (
                  <span
                    key={m.key}
                    className={`weight-legend__item${pts === 0 ? ' is-muted' : ''}`}
                  >
                    <i className="weight-legend__dot" style={{ backgroundColor: m.color }} />
                    <span>{m.label}:</span>
                    <strong>{pts}đ</strong>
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
                    {activeJob.location || 'Toàn quốc'} ·{' '}
                    {WORK_MODE_LABEL[activeJob.workMode] || activeJob.workMode} ·{' '}
                    {formatSalary(activeJob.salaryMin, activeJob.salaryMax)}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <Tag color="success">{data?.items?.length || 0} ứng viên</Tag>
                  <Tag color="processing">{avgMatch}% match TB</Tag>
                </div>
              </div>
            )}

            <h3 style={{ margin: '18px 0 14px', fontSize: 16 }}>Ứng viên gợi ý hàng đầu</h3>

            {isLoading ? (
              <Skeleton active avatar paragraph={{ rows: 4 }} />
            ) : data?.items && data.items.length > 0 ? (
              <div style={{ display: 'grid', gap: 16 }}>
                {data.items.map((item) => {
                  const cand = item.candidate;
                  const name = cand.fullName || cand.email;
                  const reasons = buildMatchReasons(item, activeWeights);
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
                              {cand.desiredTitle || 'Ứng viên'}
                            </div>
                          </div>
                        </div>

                        <span className="sugg-match-pill">
                          ↗ {item.percent}% match ({item.totalScore}/{item.maxScore}đ)
                        </span>
                      </div>

                      <div className="sugg-reasons-box">
                        <div className="sugg-reasons-box__title">Điểm mạnh nổi bật:</div>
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
                                  <span>{m.label}</span>
                                  <strong>
                                    {maxPts === 0 ? 'Bỏ qua' : `${gotPts}/${maxPts}đ`}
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
                            {isExpanded ? 'Thu gọn đầu điểm' : 'Chi tiết 9 tiêu chí'}
                          </Button>
                          <Button
                            type="primary"
                            ghost
                            onClick={() => setSelectedCandidateId(cand._id)}
                          >
                            Xem hồ sơ <ArrowRightOutlined />
                          </Button>
                        </Space>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <Empty description="Chưa tìm thấy ứng viên phù hợp với tin này" />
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
