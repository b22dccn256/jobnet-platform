import type { PremiumPackage } from '@/types';

export function isProCustomWeightsPackage(pkg?: Partial<PremiumPackage> | string | null): boolean {
  if (!pkg || typeof pkg !== 'object') return false;
  if (pkg.allowCustomWeights === true) return true;
  if (
    Array.isArray(pkg.features) &&
    pkg.features.some((f) => /9\s*tiêu\s*chí|tùy\s*chỉnh\s*đầu\s*điểm/i.test(f))
  ) {
    return true;
  }
  if (pkg.allowCustomWeights === false) return false;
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
