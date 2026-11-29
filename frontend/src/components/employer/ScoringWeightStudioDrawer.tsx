'use client';

import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Alert, Button, Drawer, Segmented, Space, Tag } from 'antd';
import {
  CheckCircleFilled,
  CrownOutlined,
  ExclamationCircleFilled,
  MinusOutlined,
  PlusOutlined,
  ReloadOutlined,
  SlidersOutlined,
} from '@ant-design/icons';
import {
  clampCriterionValue,
  CLUSTER_META,
  CRITERIA_META,
  DEFAULT_WEIGHTS,
  detectPreset,
  normalizeWeightsTo105,
  PRESETS,
  SINGLE_CRITERION_MAX,
  sumWeights,
  TOTAL_SCORE_CAP,
  type ClusterId,
  type CriterionMeta,
  type PresetKey,
} from '@/lib/scoring-weights';
import type { ScoreBreakdown } from '@/types';

interface ScoringWeightStudioDrawerProps {
  open: boolean;
  canCustomize: boolean;
  submitting: boolean;
  jobTitle?: string;
  activeWeights: ScoreBreakdown;
  onClose: () => void;
  onApply: (weights: ScoreBreakdown) => void;
}

const CLUSTERS_ORDER: ClusterId[] = ['competency', 'seniority', 'readiness'];

function ScoringWeightStudioDrawerInner({
  open,
  canCustomize,
  submitting,
  jobTitle,
  activeWeights,
  onClose,
  onApply,
}: ScoringWeightStudioDrawerProps) {
  const [draftWeights, setDraftWeights] = useState<ScoreBreakdown>(() =>
    normalizeWeightsTo105(activeWeights),
  );
  const [draggingKey, setDraggingKey] = useState<keyof ScoreBreakdown | null>(null);

  useEffect(() => {
    if (open) {
      setDraftWeights(normalizeWeightsTo105(activeWeights));
      setDraggingKey(null);
    }
  }, [open, activeWeights]);

  useEffect(() => {
    if (!draggingKey) return;
    const onUp = () => setDraggingKey(null);
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    return () => {
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [draggingKey]);

  const totalPoints = useMemo(() => sumWeights(draftWeights), [draftWeights]);
  const diffFrom105 = totalPoints - TOTAL_SCORE_CAP;
  const isValid105 = totalPoints === TOTAL_SCORE_CAP;
  const currentPreset = useMemo(() => detectPreset(draftWeights), [draftWeights]);

  const setCriterion = useCallback(
    (key: keyof ScoreBreakdown, rawVal: number) => {
      if (!canCustomize) return;
      const nextVal = clampCriterionValue(rawVal);
      setDraftWeights((prev) => (prev[key] === nextVal ? prev : { ...prev, [key]: nextVal }));
    },
    [canCustomize],
  );

  const handlePresetChange = useCallback((val: PresetKey) => {
    if (val === 'custom') return;
    setDraggingKey(null);
    setDraftWeights({ ...PRESETS[val].weights });
  }, []);

  const handleResetDefault = useCallback(() => {
    setDraggingKey(null);
    setDraftWeights({ ...DEFAULT_WEIGHTS });
  }, []);

  const renderCriterionRow = (meta: CriterionMeta) => {
    const val = draftWeights[meta.key] ?? 0;
    const isRowDragging = draggingKey === meta.key;
    const effectiveSliderMax = Math.max(meta.sliderMax, val);
    const fillRatio = Math.max(0, Math.min(1, val / effectiveSliderMax));
    const deltaFromDefault = val - DEFAULT_WEIGHTS[meta.key];

    return (
      <div
        key={meta.key}
        className={`w-row${val === 0 ? ' is-zero' : ''}`}
        data-disabled={!canCustomize || undefined}
      >
        <div className="w-row__head">
          <div className="w-row__title-group">
            <span className="w-row__dot" style={{ backgroundColor: meta.color }} />
            <div style={{ minWidth: 0 }}>
              <div className="w-row__label-line">
                <span className="w-row__label">{meta.label}</span>
                <span className="w-row__base-tag">chuẩn {DEFAULT_WEIGHTS[meta.key]}đ</span>
              </div>
              <div className="w-row__sub">{meta.hint}</div>
            </div>
          </div>

          <div className="w-row__controls-right">
            {deltaFromDefault !== 0 && (
              <span
                className={`w-row__delta ${deltaFromDefault > 0 ? 'is-pos' : 'is-neg'}`}
                title={`Chênh lệch so với mức mặc định (${DEFAULT_WEIGHTS[meta.key]}đ)`}
              >
                {deltaFromDefault > 0 ? `+${deltaFromDefault}đ` : `${deltaFromDefault}đ`}
              </span>
            )}

            <div className="w-row__stepper">
              <button
                type="button"
                className="w-row__step-btn"
                disabled={!canCustomize || val <= 0}
                aria-label={`Giảm 1 điểm ${meta.label}`}
                onClick={() => setCriterion(meta.key, val - 1)}
              >
                <MinusOutlined />
              </button>
              <input
                type="number"
                className="w-row__num"
                min={0}
                max={SINGLE_CRITERION_MAX}
                value={val}
                disabled={!canCustomize}
                aria-label={`Đầu điểm ${meta.label}`}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (raw === '') {
                    setCriterion(meta.key, 0);
                    return;
                  }
                  const parsed = Number(raw);
                  if (!Number.isNaN(parsed)) {
                    setCriterion(meta.key, parsed);
                  }
                }}
              />
              <span className="w-row__unit">đ</span>
              <button
                type="button"
                className="w-row__step-btn"
                disabled={!canCustomize || val >= SINGLE_CRITERION_MAX}
                aria-label={`Tăng 1 điểm ${meta.label}`}
                onClick={() => setCriterion(meta.key, val + 1)}
              >
                <PlusOutlined />
              </button>
            </div>
          </div>
        </div>

        <div className="w-slider" data-dragging={isRowDragging || undefined}>
          <div className="w-slider__track">
            <div
              className="w-slider__fill"
              style={{
                backgroundColor: meta.color,
                transform: `scaleX(${fillRatio})`,
              }}
            />
          </div>
          <input
            type="range"
            className="w-slider__input"
            min={0}
            max={effectiveSliderMax}
            step={1}
            value={val}
            disabled={!canCustomize}
            aria-label={`Thanh trượt ${meta.label}`}
            style={{ '--thumb-color': meta.color } as React.CSSProperties}
            onPointerDown={() => {
              if (canCustomize) setDraggingKey(meta.key);
            }}
            onPointerUp={() => setDraggingKey(null)}
            onChange={(e) => setCriterion(meta.key, Number(e.target.value))}
          />
        </div>
      </div>
    );
  };

  const budgetState = isValid105 ? 'valid' : diffFrom105 < 0 ? 'under' : 'over';

  return (
    <Drawer
      title={
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            paddingRight: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <SlidersOutlined style={{ color: '#2563eb' }} />
            <span>Tùy chỉnh đầu điểm 9 tiêu chí</span>
          </div>
          <Tag
            color={isValid105 ? 'success' : diffFrom105 < 0 ? 'warning' : 'error'}
            style={{ margin: 0, fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}
          >
            {totalPoints} / {TOTAL_SCORE_CAP}đ
          </Tag>
        </div>
      }
      open={open}
      onClose={onClose}
      width={580}
      destroyOnClose={false}
      styles={{
        wrapper: { maxWidth: '95vw' },
        body: { paddingTop: 14, paddingBottom: 24 },
      }}
      footer={
        canCustomize ? (
          <div className="weight-drawer-footer">
            <div className="weight-drawer-footer__total">
              <span>Tổng hiện tại:</span>
              <strong data-state={budgetState}>
                {totalPoints} / {TOTAL_SCORE_CAP}đ
              </strong>
              {!isValid105 && (
                <span className={`weight-drawer-footer__hint is-${budgetState}`}>
                  {diffFrom105 < 0
                    ? `(Cần cộng thêm ${Math.abs(diffFrom105)}đ)`
                    : `(Cần giảm bớt ${diffFrom105}đ)`}
                </span>
              )}
            </div>
            <Space>
              <Button
                icon={<ReloadOutlined />}
                disabled={submitting}
                onClick={handleResetDefault}
              >
                Mặc định 105đ
              </Button>
              <Button
                type="primary"
                disabled={!isValid105}
                loading={submitting}
                onClick={() => {
                  if (isValid105) {
                    onApply(draftWeights);
                  }
                }}
              >
                Áp dụng &amp; Chấm lại
              </Button>
            </Space>
          </div>
        ) : (
          <div className="weight-drawer-footer">
            <span style={{ fontSize: 13, color: '#64748b' }}>
              Yêu cầu Gói Doanh Nghiệp Pro để lưu trọng số riêng
            </span>
            <Link href="/employer/upgrade" onClick={onClose}>
              <Button type="primary" icon={<CrownOutlined />}>
                Nâng cấp lên Gói Pro
              </Button>
            </Link>
          </div>
        )
      }
    >
      {!canCustomize && (
        <Alert
          type="info"
          showIcon
          icon={<CrownOutlined />}
          style={{ marginBottom: 16, borderRadius: 12 }}
          message="Quyền lợi nâng cao thuộc Gói Doanh Nghiệp Pro"
          description="Gói hiện tại của bạn hỗ trợ gợi ý ứng viên theo bộ trọng số chuẩn 105đ. Hãy nâng cấp lên Gói Doanh Nghiệp Pro để tùy chỉnh đầu điểm riêng cho từng vị trí tuyển dụng."
          action={
            <Link href="/employer/upgrade" onClick={onClose}>
              <Button size="small" type="primary">
                Xem gói Pro
              </Button>
            </Link>
          }
        />
      )}

      {/* Sticky 105-Point Budget Meter */}
      <div
        className={`w-equilibrium is-${budgetState}`}
        data-dragging={Boolean(draggingKey) || undefined}
      >
        <div className="w-equilibrium__top">
          <div className="w-equilibrium__position">
            {jobTitle ? (
              <>
                <span>Vị trí:</span> <strong>{jobTitle}</strong>
              </>
            ) : (
              <strong>Ngân sách cố định 105 điểm</strong>
            )}
          </div>
          <span className={`w-equilibrium__status is-${budgetState}`}>
            {isValid105 ? (
              <>
                <CheckCircleFilled /> Đủ chuẩn 105 / 105đ
              </>
            ) : diffFrom105 < 0 ? (
              <>
                <ExclamationCircleFilled /> Còn thiếu {Math.abs(diffFrom105)}đ ({totalPoints}/105đ)
              </>
            ) : (
              <>
                <ExclamationCircleFilled /> Đang vượt {diffFrom105}đ ({totalPoints}/105đ)
              </>
            )}
          </span>
        </div>

        <div className="w-equilibrium__bar" role="img" aria-label="Thanh ngân sách 105 điểm">
          {CRITERIA_META.map((m) => {
            const pts = draftWeights[m.key] || 0;
            if (pts <= 0) return null;
            return (
              <div
                key={m.key}
                className="w-equilibrium__seg"
                style={{
                  flexGrow: pts,
                  backgroundColor: m.color,
                }}
                title={`${m.label}: ${pts}đ`}
              />
            );
          })}
          {diffFrom105 < 0 && (
            <div
              className="w-equilibrium__seg is-empty"
              style={{ flexGrow: Math.abs(diffFrom105) }}
              title={`Còn dư ${Math.abs(diffFrom105)}đ chưa phân bổ`}
            />
          )}
        </div>

        <div className="w-equilibrium__caption">
          {isValid105 ? (
            <span>
              Tổng 9 đầu điểm đã khớp đúng <strong>105 điểm</strong>. Bạn có thể bấm{' '}
              <strong>Áp dụng &amp; Chấm lại</strong> để lưu cấu hình.
            </span>
          ) : diffFrom105 < 0 ? (
            <span>
              Đang còn dư <strong>{Math.abs(diffFrom105)} điểm</strong> chưa phân bổ. Hãy cộng thêm{' '}
              <strong>{Math.abs(diffFrom105)}đ</strong> vào các tiêu chí mong muốn để đủ{' '}
              <strong>105đ</strong> trước khi lưu.
            </span>
          ) : (
            <span>
              Tổng điểm đang vượt mức chuẩn <strong>{diffFrom105} điểm</strong>. Hãy giảm bớt{' '}
              <strong>{diffFrom105}đ</strong> ở các tiêu chí khác để đưa tổng về đúng{' '}
              <strong>105đ</strong> trước khi lưu.
            </span>
          )}
        </div>
      </div>

      {/* Presets */}
      <div style={{ marginBottom: 16 }}>
        <div className="weight-preset-label">Mẫu phân bổ gợi ý nhanh (chuẩn 105đ):</div>
        <Segmented<PresetKey>
          block
          disabled={!canCustomize}
          value={currentPreset}
          onChange={handlePresetChange}
          options={[
            { value: 'default', label: PRESETS.default.label },
            { value: 'senior', label: PRESETS.senior.label },
            { value: 'fresher', label: PRESETS.fresher.label },
            { value: 'skills_first', label: PRESETS.skills_first.label },
            ...(currentPreset === 'custom' ? [{ value: 'custom' as const, label: 'Tùy chỉnh' }] : []),
          ]}
        />
      </div>

      {/* 3 Independent Criterion Groups */}
      <div className="w-clusters">
        {CLUSTERS_ORDER.map((clusterId) => {
          const cMeta = CLUSTER_META[clusterId];
          const items = CRITERIA_META.filter((m) => m.cluster === clusterId);
          const clusterSum = items.reduce((acc, m) => acc + (draftWeights[m.key] || 0), 0);

          return (
            <section key={clusterId} className="w-cluster">
              <header className="w-cluster__head">
                <div>
                  <h3 className="w-cluster__title">{cMeta.title}</h3>
                  <p className="w-cluster__desc">{cMeta.subtitle}</p>
                </div>
                <span className="w-cluster__sum" style={{ color: cMeta.accent }}>
                  {clusterSum}đ
                </span>
              </header>
              <div className="w-cluster__rows">
                {items.map(renderCriterionRow)}
              </div>
            </section>
          );
        })}
      </div>
    </Drawer>
  );
}

const ScoringWeightStudioDrawer = memo(ScoringWeightStudioDrawerInner);
export default ScoringWeightStudioDrawer;
