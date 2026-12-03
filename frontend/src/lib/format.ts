import type { JobLevel, JobWorkMode, UserRole } from '@/types';
import type { AppLang } from '@/providers/LanguageProvider';

const toMillion = (value: number) => {
  const million = value / 1_000_000;
  return Number.isInteger(million) ? String(million) : million.toFixed(1);
};

/** Format a VND salary range into a short localized label (e.g. "15 - 25 triệu" / "15 - 25M VND"). */
export function formatSalary(min?: number, max?: number, lang: AppLang = 'VI'): string {
  const unit = lang === 'EN' ? 'M VND' : ' triệu';
  if (!min && !max) return lang === 'EN' ? 'Negotiable' : 'Thoả thuận';
  if (min && max) return `${toMillion(min)} - ${toMillion(max)}${unit}`;
  if (min) return lang === 'EN' ? `From ${toMillion(min)}${unit}` : `Từ ${toMillion(min)} triệu`;
  return lang === 'EN' ? `Up to ${toMillion(max as number)}${unit}` : `Đến ${toMillion(max as number)} triệu`;
}

export const WORK_MODE_LABEL: Record<JobWorkMode, string> = {
  onsite: 'Tại văn phòng',
  remote: 'Từ xa',
  hybrid: 'Linh hoạt',
};

export const WORK_MODE_LABEL_EN: Record<JobWorkMode, string> = {
  onsite: 'Onsite',
  remote: 'Remote',
  hybrid: 'Hybrid',
};

export function getWorkModeLabel(mode?: JobWorkMode | string, lang: AppLang = 'VI'): string {
  if (!mode) return '';
  if (lang === 'EN') return WORK_MODE_LABEL_EN[mode as JobWorkMode] || mode;
  return WORK_MODE_LABEL[mode as JobWorkMode] || mode;
}

export const LEVEL_LABEL: Record<JobLevel, string> = {
  intern: 'Thực tập',
  junior: 'Junior',
  middle: 'Middle',
  senior: 'Senior',
};

export const LEVEL_LABEL_EN: Record<JobLevel, string> = {
  intern: 'Intern',
  junior: 'Junior',
  middle: 'Middle',
  senior: 'Senior',
};

export function getLevelLabel(level?: JobLevel | string, lang: AppLang = 'VI'): string {
  if (!level) return '';
  if (lang === 'EN') return LEVEL_LABEL_EN[level as JobLevel] || level;
  return LEVEL_LABEL[level as JobLevel] || level;
}

export const ROLE_LABEL: Record<UserRole, string> = {
  candidate: 'Ứng viên',
  employer: 'Nhà tuyển dụng',
  admin: 'Quản trị viên',
};

export const ROLE_LABEL_EN: Record<UserRole, string> = {
  candidate: 'Candidate',
  employer: 'Employer',
  admin: 'Admin',
};

export function getRoleLabel(role?: UserRole | string, lang: AppLang = 'VI'): string {
  if (!role) return '';
  if (lang === 'EN') return ROLE_LABEL_EN[role as UserRole] || role;
  return ROLE_LABEL[role as UserRole] || role;
}

const CATEGORY_EN_MAP: Record<string, string> = {
  'Công nghệ thông tin': 'Information Technology',
  'Công nghệ thông tin & Phần mềm': 'IT & Software Engineering',
  'Dữ liệu & Trí tuệ nhân tạo (AI)': 'Data & Artificial Intelligence (AI)',
  'Thiết kế & Sáng tạo (UI/UX)': 'Design & Creative (UI/UX)',
  'Marketing & Truyền thông': 'Marketing & Communications',
  'Kinh doanh & Bán hàng': 'Sales & Business Development',
  'Tài chính, Kế toán & Kiểm toán': 'Finance, Accounting & Audit',
  'Nhân sự, Hành chính & Biên phiên dịch': 'HR, Admin & Translation',
  'Kỹ thuật, Xây dựng & Chuỗi cung ứng': 'Engineering, Construction & Supply Chain',
  'Ngành nghề khác': 'Other Industries',
};

export function localizeCategoryName(name: string, lang: AppLang = 'VI'): string {
  if (lang !== 'EN') return name;
  return CATEGORY_EN_MAP[name] || name;
}

/** Default landing route for each role after login / register. */
export const HOME_BY_ROLE: Record<UserRole, string> = {
  admin: '/admin/reports',
  employer: '/employer/dashboard',
  candidate: '/jobs',
};

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

/** Resolve either a full external URL or an uploaded storage key into a browser-loadable URL. */
export function resolveAssetUrl(raw?: string | null): string {
  if (!raw) return '';
  if (/^(https?:\/\/|data:|blob:)/i.test(raw)) return raw;
  return `${API_BASE.replace(/\/+$/, '')}/storage/file?key=${encodeURIComponent(raw)}`;
}

export function formatMonthYear(value?: string | Date | null): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

export function formatPeriod(
  start?: string | Date | null,
  end?: string | Date | null,
  lang: AppLang = 'VI',
): string {
  const s = formatMonthYear(start);
  const e = formatMonthYear(end);
  if (s && e) return `${s} - ${e}`;
  if (s) return `${s} - ${lang === 'EN' ? 'Present' : 'Hiện tại'}`;
  if (e) return `${lang === 'EN' ? 'Until' : 'Đến'} ${e}`;
  return '';
}
