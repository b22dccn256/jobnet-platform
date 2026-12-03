import type { ScoreBreakdown } from '@/types';

export const TOTAL_SCORE_CAP = 105;
export const SINGLE_CRITERION_MAX = 105;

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

export const DEFAULT_WEIGHTS: ScoreBreakdown = {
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

export type ClusterId = 'competency' | 'seniority' | 'readiness';

export const CLUSTER_META: Record<
  ClusterId,
  { title: string; titleEn: string; subtitle: string; subtitleEn: string; accent: string }
> = {
  competency: {
    title: 'Nhóm 1 · Năng lực Chuyên môn & Thực chiến',
    titleEn: 'Group 1 · Technical Competency & Practice',
    subtitle: 'Kỹ năng công nghệ, dự án thực tế và trình độ đào tạo',
    subtitleEn: 'Technical skills, real-world projects, and academic background',
    accent: '#2563eb',
  },
  seniority: {
    title: 'Nhóm 2 · Thâm niên & Định vị Vị trí',
    titleEn: 'Group 2 · Seniority & Role Alignment',
    subtitle: 'Số năm kinh nghiệm, cấp bậc chuyên môn và chức danh mục tiêu',
    subtitleEn: 'Years of experience, seniority level, and target job title',
    accent: '#4f46e5',
  },
  readiness: {
    title: 'Nhóm 3 · Đãi ngộ, Khu vực & Chất lượng CV',
    titleEn: 'Group 3 · Compensation, Location & CV Quality',
    subtitle: 'Ngân sách lương, địa điểm/hình thức làm việc và độ hoàn thiện hồ sơ',
    subtitleEn: 'Salary budget, work location/mode, and profile completeness',
    accent: '#0d9488',
  },
};

export interface CriterionMeta {
  key: keyof ScoreBreakdown;
  label: string;
  labelEn: string;
  shortLabel: string;
  shortLabelEn: string;
  hint: string;
  hintEn: string;
  color: string;
  cluster: ClusterId;
  sliderMax: number;
}

export const CRITERIA_META: CriterionMeta[] = [
  {
    key: 'skills',
    label: 'Kỹ năng chuyên môn',
    labelEn: 'Technical skills',
    shortLabel: 'Kỹ năng',
    shortLabelEn: 'Skills',
    hint: 'Đối chiếu từ khóa kỹ năng tin đăng với CV, dự án và kinh nghiệm',
    hintEn: 'Matches job required skills against CV, projects, and experience',
    color: '#2563eb',
    cluster: 'competency',
    sliderMax: 70,
  },
  {
    key: 'projects',
    label: 'Dự án thực tế',
    labelEn: 'Real projects',
    shortLabel: 'Dự án',
    shortLabelEn: 'Projects',
    hint: 'Số lượng dự án và mức độ trùng khớp công nghệ đã triển khai',
    hintEn: 'Number of projects and tech stack overlap',
    color: '#0284c7',
    cluster: 'competency',
    sliderMax: 50,
  },
  {
    key: 'education',
    label: 'Trình độ học vấn',
    labelEn: 'Education',
    shortLabel: 'Học vấn',
    shortLabelEn: 'Education',
    hint: 'Bằng cấp và chuyên ngành đào tạo so với yêu cầu tuyển dụng',
    hintEn: 'Degree and major alignment with job requirements',
    color: '#7c3aed',
    cluster: 'competency',
    sliderMax: 35,
  },
  {
    key: 'experience',
    label: 'Kinh nghiệm làm việc',
    labelEn: 'Work experience',
    shortLabel: 'Kinh nghiệm',
    shortLabelEn: 'Experience',
    hint: 'Tổng số năm kinh nghiệm thực tế và mức độ liên quan vị trí',
    hintEn: 'Total years of experience and role relevance',
    color: '#4f46e5',
    cluster: 'seniority',
    sliderMax: 60,
  },
  {
    key: 'level',
    label: 'Cấp bậc chuyên môn',
    labelEn: 'Seniority level',
    shortLabel: 'Cấp bậc',
    shortLabelEn: 'Level',
    hint: 'Khoảng cách giữa cấp bậc mong muốn và cấp bậc tuyển dụng',
    hintEn: 'Alignment between candidate level and job level',
    color: '#6366f1',
    cluster: 'seniority',
    sliderMax: 40,
  },
  {
    key: 'title',
    label: 'Chức danh mục tiêu',
    labelEn: 'Target title',
    shortLabel: 'Chức danh',
    shortLabelEn: 'Title',
    hint: 'Độ khớp từ khóa giữa vị trí mong muốn và tiêu đề tin đăng',
    hintEn: 'Keyword match between desired role and job title',
    color: '#059669',
    cluster: 'seniority',
    sliderMax: 35,
  },
  {
    key: 'salary',
    label: 'Kỳ vọng thu nhập',
    labelEn: 'Salary expectation',
    shortLabel: 'Lương',
    shortLabelEn: 'Salary',
    hint: 'Mức lương mong muốn nằm trong ngân sách chi trả của công ty',
    hintEn: 'Expected salary fits within the company budget',
    color: '#d97706',
    cluster: 'readiness',
    sliderMax: 35,
  },
  {
    key: 'location',
    label: 'Địa điểm & Hình thức',
    labelEn: 'Location & Mode',
    shortLabel: 'Địa điểm',
    shortLabelEn: 'Location',
    hint: 'Khớp tỉnh/thành phố làm việc hoặc hỗ trợ làm việc từ xa',
    hintEn: 'Matches work city or remote work support',
    color: '#ea580c',
    cluster: 'readiness',
    sliderMax: 35,
  },
  {
    key: 'profileQuality',
    label: 'Độ hoàn thiện hồ sơ',
    labelEn: 'Profile completeness',
    shortLabel: 'Hồ sơ CV',
    shortLabelEn: 'CV Quality',
    hint: 'Ảnh đại diện, giới thiệu, xác thực tài khoản và đầy đủ mục CV',
    hintEn: 'Avatar, summary, verified account, and complete CV sections',
    color: '#0d9488',
    cluster: 'readiness',
    sliderMax: 35,
  },
];

export type PresetKey = 'default' | 'senior' | 'fresher' | 'skills_first' | 'custom';

export const PRESETS: Record<
  Exclude<PresetKey, 'custom'>,
  { label: string; labelEn: string; weights: ScoreBreakdown }
> = {
  default: {
    label: 'Chuẩn 105đ',
    labelEn: 'Standard 105pt',
    weights: { ...DEFAULT_WEIGHTS },
  },
  senior: {
    label: 'Senior / Lead',
    labelEn: 'Senior / Lead',
    weights: {
      skills: 36,
      experience: 32,
      level: 14,
      projects: 10,
      title: 4,
      salary: 4,
      location: 3,
      education: 0,
      profileQuality: 2,
    },
  },
  fresher: {
    label: 'Intern / Fresher',
    labelEn: 'Intern / Fresher',
    weights: {
      skills: 28,
      experience: 5,
      level: 10,
      projects: 26,
      title: 5,
      salary: 5,
      location: 5,
      education: 14,
      profileQuality: 7,
    },
  },
  skills_first: {
    label: 'Thuần Kỹ năng',
    labelEn: 'Skills-First',
    weights: {
      skills: 48,
      experience: 20,
      level: 6,
      projects: 20,
      title: 2,
      salary: 4,
      location: 3,
      education: 0,
      profileQuality: 2,
    },
  },
};

export function sumWeights(w: ScoreBreakdown): number {
  return SCORE_KEYS.reduce((acc, k) => acc + (w[k] || 0), 0);
}

export function detectPreset(w: ScoreBreakdown): PresetKey {
  for (const [key, preset] of Object.entries(PRESETS) as Array<
    [Exclude<PresetKey, 'custom'>, { label: string; weights: ScoreBreakdown }]
  >) {
    if (SCORE_KEYS.every((k) => w[k] === preset.weights[k])) {
      return key;
    }
  }
  return 'custom';
}

export function clampCriterionValue(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(SINGLE_CRITERION_MAX, Math.round(val)));
}

export function normalizeWeightsTo105(
  raw?: Partial<Record<keyof ScoreBreakdown, unknown>> | null,
): ScoreBreakdown {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_WEIGHTS };
  }

  const exact: ScoreBreakdown = { ...DEFAULT_WEIGHTS };
  for (const key of SCORE_KEYS) {
    const val = raw[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      exact[key] = clampCriterionValue(val);
    }
  }

  const rawSum = sumWeights(exact);
  if (rawSum <= 0) return { ...DEFAULT_WEIGHTS };
  if (rawSum === TOTAL_SCORE_CAP) return exact;

  const scaled = SCORE_KEYS.map((key) => {
    const continuous = (exact[key] * TOTAL_SCORE_CAP) / rawSum;
    const fl = Math.floor(continuous + 1e-9);
    return { key, fl, rem: Math.max(0, continuous - fl) };
  });
  const used = scaled.reduce((acc, s) => acc + s.fl, 0);
  const shortfall = TOTAL_SCORE_CAP - used;
  scaled.sort((a, b) => b.rem - a.rem || SCORE_KEYS.indexOf(a.key) - SCORE_KEYS.indexOf(b.key));

  const out: ScoreBreakdown = { ...DEFAULT_WEIGHTS };
  for (let i = 0; i < scaled.length; i += 1) {
    out[scaled[i].key] = scaled[i].fl + (i < shortfall ? 1 : 0);
  }
  return out;
}
