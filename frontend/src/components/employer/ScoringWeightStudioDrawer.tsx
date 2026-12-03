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
import { useLanguage } from '@/providers/LanguageProvider';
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
  const { lang, tr } = useLanguage();
  const isEn = lang === 'EN';
  const ptUnit = tr('đ', 'pt');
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
    const metaLabel = isEn ? meta.labelEn : meta.label;
    const metaHint = isEn ? meta.hintEn : meta.hint;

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
                <span className="w-row__label">{metaLabel}</span>
                <span className="w-row__base-tag">
                  {tr('chuẩn', 'base')} {DEFAULT_WEIGHTS[meta.key]}
                  {ptUnit}
                </span>
              </div>
              <div className="w-row__sub">{metaHint}</div>
            </div>
          </div>

          <div className="w-row__controls-right">
            {deltaFromDefault !== 0 && (
              <span
                className={`w-row__delta ${deltaFromDefault > 0 ? 'is-pos' : 'is-neg'}`}
                title={tr(
                  `Chênh lệch so với mức mặc định (${DEFAULT_WEIGHTS[meta.key]}đ)`,
                  `Delta vs default (${DEFAULT_WEIGHTS[meta.key]}pt)`,
                )}
              >
                {deltaFromDefault > 0 ? `+${deltaFromDefault}${ptUnit}` : `${deltaFromDefault}${ptUnit}`}
              </span>
            )}

            <div className="w-row__stepper">
              <button
                type="button"
                className="w-row__step-btn"
                disabled={!canCustomize || val <= 0}
                aria-label={tr(`Giảm 1 điểm ${metaLabel}`, `Decrease ${metaLabel} by 1`)}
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
                aria-label={tr(`Đầu điểm ${metaLabel}`, `Weight for ${metaLabel}`)}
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
              <span className="w-row__unit">{ptUnit}</span>
              <button
                type="button"
                className="w-row__step-btn"
                disabled={!canCustomize || val >= SINGLE_CRITERION_MAX}
                aria-label={tr(`Tăng 1 điểm ${metaLabel}`, `Increase ${metaLabel} by 1`)}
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
            aria-label={tr(`Thanh trượt ${metaLabel}`, `${metaLabel} slider`)}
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
            <span>{tr('Tùy chỉnh đầu điểm 9 tiêu chí', 'Customize 9-criteria weights')}</span>
          </div>
          <Tag
            color={isValid105 ? 'success' : diffFrom105 < 0 ? 'warning' : 'error'}
            style={{ margin: 0, fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}
          >
            {totalPoints} / {TOTAL_SCORE_CAP}{ptUnit}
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
              <span>{tr('Tổng hiện tại:', 'Current total:')}</span>
              <strong data-state={budgetState}>
                {totalPoints} / {TOTAL_SCORE_CAP}{ptUnit}
              </strong>
              {!isValid105 && (
                <span className={`weight-drawer-footer__hint is-${budgetState}`}>
                  {diffFrom105 < 0
                    ? tr(`(Cần cộng thêm ${Math.abs(diffFrom105)}đ)`, `(Add ${Math.abs(diffFrom105)}pt more)`)
                    : tr(`(Cần giảm bớt ${diffFrom105}đ)`, `(Reduce by ${diffFrom105}pt)`)}
                </span>
              )}
            </div>
            <Space>
              <Button
                icon={<ReloadOutlined />}
                disabled={submitting}
                onClick={handleResetDefault}
              >
                {tr('Mặc định 105đ', 'Default 105pt')}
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
                {tr('Áp dụng & Chấm lại', 'Apply & Re-score')}
              </Button>
            </Space>
          </div>
        ) : (
          <div className="weight-drawer-footer">
            <span style={{ fontSize: 13, color: '#64748b' }}>
              {tr('Yêu cầu Gói Doanh Nghiệp Pro để lưu trọng số riêng', 'Enterprise Pro package required to save custom weights')}
            </span>
            <Link href="/employer/upgrade" onClick={onClose}>
              <Button type="primary" icon={<CrownOutlined />}>
                {tr('Nâng cấp lên Gói Pro', 'Upgrade to Pro')}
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
          message={tr('Quyền lợi nâng cao thuộc Gói Doanh Nghiệp Pro', 'Enterprise Pro feature')}
          description={tr(
            'Gói hiện tại của bạn hỗ trợ gợi ý ứng viên theo bộ trọng số chuẩn 105đ. Hãy nâng cấp lên Gói Doanh Nghiệp Pro để tùy chỉnh đầu điểm riêng cho từng vị trí tuyển dụng.',
            'Your current plan uses the standard 105-point weights. Upgrade to Enterprise Pro to customize scoring weights per job posting.',
          )}
          action={
            <Link href="/employer/upgrade" onClick={onClose}>
              <Button size="small" type="primary">
                {tr('Xem gói Pro', 'View Pro plans')}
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
                <span>{tr('Vị trí:', 'Role:')}</span> <strong>{jobTitle}</strong>
              </>
            ) : (
              <strong>{tr('Ngân sách cố định 105 điểm', 'Fixed 105-point budget')}</strong>
            )}
          </div>
          <span className={`w-equilibrium__status is-${budgetState}`}>
            {isValid105 ? (
              <>
                <CheckCircleFilled /> {tr('Đủ chuẩn 105 / 105đ', 'Balanced 105 / 105pt')}
              </>
            ) : diffFrom105 < 0 ? (
              <>
                <ExclamationCircleFilled />{' '}
                {tr(`Còn thiếu ${Math.abs(diffFrom105)}đ`, `Need ${Math.abs(diffFrom105)}pt more`)} ({totalPoints}/105{ptUnit})
              </>
            ) : (
              <>
                <ExclamationCircleFilled />{' '}
                {tr(`Đang vượt ${diffFrom105}đ`, `Over by ${diffFrom105}pt`)} ({totalPoints}/105{ptUnit})
              </>
            )}
          </span>
        </div>

        <div className="w-equilibrium__bar" role="img" aria-label={tr('Thanh ngân sách 105 điểm', '105-point budget bar')}>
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
                title={`${isEn ? m.labelEn : m.label}: ${pts}${ptUnit}`}
              />
            );
          })}
          {diffFrom105 < 0 && (
            <div
              className="w-equilibrium__seg is-empty"
              style={{ flexGrow: Math.abs(diffFrom105) }}
              title={tr(`Còn dư ${Math.abs(diffFrom105)}đ chưa phân bổ`, `${Math.abs(diffFrom105)}pt unallocated`)}
            />
          )}
        </div>

        <div className="w-equilibrium__caption">
          {isValid105 ? (
            <span>
              {tr('Tổng 9 đầu điểm đã khớp đúng', 'All 9 weights sum to exactly')}{' '}
              <strong>105 {tr('điểm', 'points')}</strong>. {tr('Bạn có thể bấm', 'Click')}{' '}
              <strong>{tr('Áp dụng & Chấm lại', 'Apply & Re-score')}</strong> {tr('để lưu cấu hình.', 'to save.')}
            </span>
          ) : diffFrom105 < 0 ? (
            <span>
              {tr('Đang còn dư', 'Remaining')} <strong>{Math.abs(diffFrom105)} {tr('điểm', 'points')}</strong>{' '}
              {tr('chưa phân bổ. Hãy cộng thêm', 'unallocated. Add')}{' '}
              <strong>{Math.abs(diffFrom105)}{ptUnit}</strong>{' '}
              {tr('vào các tiêu chí mong muốn để đủ', 'to reach')} <strong>105{ptUnit}</strong>{' '}
              {tr('trước khi lưu.', 'before saving.')}
            </span>
          ) : (
            <span>
              {tr('Tổng điểm đang vượt mức chuẩn', 'Total exceeds cap by')}{' '}
              <strong>{diffFrom105} {tr('điểm', 'points')}</strong>. {tr('Hãy giảm bớt', 'Reduce')}{' '}
              <strong>{diffFrom105}{ptUnit}</strong> {tr('ở các tiêu chí khác để đưa tổng về đúng', 'to bring total back to')}{' '}
              <strong>105{ptUnit}</strong> {tr('trước khi lưu.', 'before saving.')}
            </span>
          )}
        </div>
      </div>

      {/* Presets */}
      <div style={{ marginBottom: 16 }}>
        <div className="weight-preset-label">
          {tr('Mẫu phân bổ gợi ý nhanh (chuẩn 105đ):', 'Quick weight presets (105pt total):')}
        </div>
        <Segmented<PresetKey>
          block
          disabled={!canCustomize}
          value={currentPreset}
          onChange={handlePresetChange}
          options={[
            { value: 'default', label: isEn ? PRESETS.default.labelEn : PRESETS.default.label },
            { value: 'senior', label: isEn ? PRESETS.senior.labelEn : PRESETS.senior.label },
            { value: 'fresher', label: isEn ? PRESETS.fresher.labelEn : PRESETS.fresher.label },
            { value: 'skills_first', label: isEn ? PRESETS.skills_first.labelEn : PRESETS.skills_first.label },
            ...(currentPreset === 'custom' ? [{ value: 'custom' as const, label: tr('Tùy chỉnh', 'Custom') }] : []),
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
                  <h3 className="w-cluster__title">{isEn ? cMeta.titleEn : cMeta.title}</h3>
                  <p className="w-cluster__desc">{isEn ? cMeta.subtitleEn : cMeta.subtitle}</p>
                </div>
                <span className="w-cluster__sum" style={{ color: cMeta.accent }}>
                  {clusterSum}{ptUnit}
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
