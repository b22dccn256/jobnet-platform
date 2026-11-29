export interface ScoreBreakdown {
  skills: number;
  experience: number;
  level: number;
  projects: number;
  title: number;
  salary: number;
  location: number;
  education: number;
  profileQuality: number;
}

export const TOTAL_SCORE_BUDGET = 105;

export const SCORE_KEYS: Array<keyof ScoreBreakdown> = [
  'skills',
  'experience',
  'level',
  'projects',
  'title',
  'salary',
  'location',
  'education',
  'profileQuality',
];

export const DEFAULT_SCORE_WEIGHTS: ScoreBreakdown = {
  skills: 35,
  experience: 25,
  level: 10,
  projects: 10,
  title: 5,
  salary: 5,
  location: 5,
  education: 5,
  profileQuality: 5,
};

function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function sumScoreWeights(weights: ScoreBreakdown): number {
  return SCORE_KEYS.reduce((acc, key) => acc + (weights[key] || 0), 0);
}

/**
 * Làm sạch từng đầu điểm nguyên không âm [0..105] mà KHÔNG tự ý thay đổi các đầu điểm khác.
 */
export function sanitizeExactWeights(
  raw?: Partial<Record<keyof ScoreBreakdown, unknown>> | null,
  fallback: ScoreBreakdown = DEFAULT_SCORE_WEIGHTS,
): ScoreBreakdown {
  const out: ScoreBreakdown = { ...fallback };
  if (!raw || typeof raw !== 'object') return out;

  for (const key of SCORE_KEYS) {
    const val = raw[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      out[key] = clampInt(val, 0, TOTAL_SCORE_BUDGET);
    }
  }
  return out;
}

/**
 * Chuẩn hóa an toàn khi đọc dữ liệu cũ từ DB (đảm bảo luôn trả về tổng 105 điểm).
 */
export function normalizeWeightsTo105(
  raw?: Partial<Record<keyof ScoreBreakdown, unknown>> | null,
): ScoreBreakdown {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_SCORE_WEIGHTS };
  }

  const exact = sanitizeExactWeights(raw);
  const rawSum = sumScoreWeights(exact);

  if (rawSum <= 0) {
    return { ...DEFAULT_SCORE_WEIGHTS };
  }
  if (rawSum === TOTAL_SCORE_BUDGET) {
    return exact;
  }

  const scaled = SCORE_KEYS.map((key) => {
    const continuous = (exact[key] * TOTAL_SCORE_BUDGET) / rawSum;
    const fl = Math.floor(continuous + 1e-9);
    return { key, fl, rem: Math.max(0, continuous - fl) };
  });

  const used = scaled.reduce((acc, s) => acc + s.fl, 0);
  const shortfall = TOTAL_SCORE_BUDGET - used;
  scaled.sort((a, b) => b.rem - a.rem || SCORE_KEYS.indexOf(a.key) - SCORE_KEYS.indexOf(b.key));

  const out: ScoreBreakdown = { ...DEFAULT_SCORE_WEIGHTS };
  for (let i = 0; i < scaled.length; i += 1) {
    out[scaled[i].key] = scaled[i].fl + (i < shortfall ? 1 : 0);
  }
  return out;
}
