import type { PremiumPackage } from '@/types';

export function isProCustomWeightsPackage(pkg?: Partial<PremiumPackage> | string | null): boolean {
  if (!pkg || typeof pkg !== 'object') return false;
  // Cờ do Admin đặt tường minh luôn được ưu tiên (đồng bộ với backend).
  if (pkg.allowCustomWeights === true) return true;
  if (pkg.allowCustomWeights === false) return false;
  if (
    Array.isArray(pkg.features) &&
    pkg.features.some((f) => /9\s*tiêu\s*chí|tùy\s*chỉnh\s*đầu\s*điểm/i.test(f))
  ) {
    return true;
  }
  return Boolean(
    (pkg.price ?? 0) >= 1_000_000 ||
      (pkg.postLimit ?? 0) >= 50 ||
      /\bpro\b/i.test(pkg.name || ''),
  );
}

export function isCandidateSuggestionPackage(pkg?: Partial<PremiumPackage> | string | null): boolean {
  if (!pkg || typeof pkg !== 'object') return false;
  if (isProCustomWeightsPackage(pkg)) return true;
  if (typeof pkg.allowCandidateSuggestion === 'boolean') {
    return pkg.allowCandidateSuggestion;
  }
  if (Array.isArray(pkg.features) && pkg.features.length > 0) {
    if (pkg.features.some((f) => /gợi\s*ý\s*ứng\s*viên/i.test(f))) return true;
    if ((pkg.price ?? 0) > 0 && (pkg.price ?? 0) < 500_000) return false;
  }
  return Boolean((pkg.price ?? 0) >= 500_000 || (pkg.postLimit ?? 0) >= 10);
}

const SUGGESTION_FEATURE_RE = /gợi\s*ý\s*ứng\s*viên/i;
const CUSTOM_WEIGHTS_FEATURE_RE = /9\s*tiêu\s*chí|tùy\s*chỉnh\s*đầu\s*điểm/i;

export const DEFAULT_SUGGESTION_FEATURE = 'Mở khóa Gợi ý ứng viên thông minh';
export const DEFAULT_CUSTOM_WEIGHTS_FEATURE = 'Tùy chỉnh đầu điểm 9 tiêu chí chấm điểm ứng viên';

/** Đồng bộ danh sách tag Quyền lợi theo 2 cờ bật/tắt tính năng của gói. */
export function syncCapabilityFeatures(
  features: string[] = [],
  allowCandidateSuggestion: boolean,
  allowCustomWeights: boolean,
): string[] {
  const effectiveSuggestion = Boolean(allowCandidateSuggestion || allowCustomWeights);
  let next = features.map((f) => f.trim()).filter(Boolean);

  if (allowCustomWeights) {
    if (!next.some((f) => CUSTOM_WEIGHTS_FEATURE_RE.test(f))) {
      next.push(DEFAULT_CUSTOM_WEIGHTS_FEATURE);
    }
  } else {
    next = next.filter((f) => !CUSTOM_WEIGHTS_FEATURE_RE.test(f));
  }

  if (effectiveSuggestion) {
    if (!next.some((f) => SUGGESTION_FEATURE_RE.test(f))) {
      next.push(DEFAULT_SUGGESTION_FEATURE);
    }
  } else {
    next = next.filter((f) => !SUGGESTION_FEATURE_RE.test(f));
  }

  return next;
}
