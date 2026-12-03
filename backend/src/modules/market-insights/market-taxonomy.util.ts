import { normalizeVietnamese } from '../../common/utils/string.util';

export interface IndustryTaxonomyEntry {
  label: string;
  keywords: string[];
}

export const INDUSTRY_TAXONOMY: IndustryTaxonomyEntry[] = [
  {
    label: 'Công nghệ thông tin & Phần mềm',
    keywords: [
      'backend',
      'frontend',
      'fullstack',
      'full stack',
      'software',
      'developer',
      'engineer',
      'lap trinh',
      'phan mem',
      'nestjs',
      'nextjs',
      'nodejs',
      'react',
      'angular',
      'vue',
      'typescript',
      'javascript',
      'java',
      'spring',
      'php',
      'laravel',
      'golang',
      'dotnet',
      'csharp',
      'mobile',
      'android',
      'ios',
      'flutter',
      'react native',
      'devops',
      'cloud',
      'kubernetes',
      'docker',
      'aws',
      'qa',
      'tester',
      'kiem thu',
      'it support',
      'sysadmin',
      'network',
      'security',
      'bao mat',
      'an toan thong tin',
      'erp',
      'sap',
      'wordpress',
      'informatik',
      'entwickler',
      'systemadministrator',
    ],
  },
  {
    label: 'Dữ liệu & Trí tuệ nhân tạo (AI)',
    keywords: [
      'data',
      'du lieu',
      'ai',
      'artificial intelligence',
      'machine learning',
      'deep learning',
      'tri tue nhan tao',
      'llm',
      'nlp',
      'computer vision',
      'data analyst',
      'data scientist',
      'data engineer',
      'data science',
      'ml engineer',
      'ai engineer',
      'datenanalyst',
      'ki',
      'business intelligence',
      'power bi',
      'tableau',
      'python',
      'big data',
      'spark',
      'etl',
      'analytics',
      'thong ke',
      'research scientist',
    ],
  },
  {
    label: 'Thiết kế & Sáng tạo (UI/UX)',
    keywords: [
      'design',
      'designer',
      'ui',
      'ux',
      'ui ux',
      'figma',
      'graphic',
      'thiet ke',
      'do hoa',
      'creative',
      'sang tao',
      'product design',
      'illustration',
      'motion',
      'video editor',
      '3d',
      'photoshop',
      'illustrator',
      'branding',
      'art director',
      'kien truc',
      'noi that',
      'mediengestalter',
      'grafik',
      'grafikdesign',
      'ux researcher',
    ],
  },
  {
    label: 'Marketing & Truyền thông',
    keywords: [
      'marketing',
      'digital marketing',
      'onlinemarketing',
      'online marketing',
      'seo',
      'sem',
      'content',
      'copywriter',
      'social media',
      'facebook ads',
      'google ads',
      'tiktok',
      'pr',
      'truyen thong',
      'thuong hieu',
      'brand',
      'growth',
      'performance',
      'ecommerce',
      'thuong mai dien tu',
      'writer',
      'freelance writer',
      'content creator',
      'livestream',
      'event',
      'kommunikation',
      'werbung',
      'media buyer',
    ],
  },
  {
    label: 'Kinh doanh & Bán hàng',
    keywords: [
      'sales',
      'kinh doanh',
      'ban hang',
      'business development',
      'bd',
      'account executive',
      'account manager',
      'account',
      'tu van',
      'consultant',
      'cham soc khach hang',
      'customer service',
      'customer success',
      'support',
      'telesales',
      'b2b',
      'b2c',
      'crm',
      'retail',
      'filialleiter',
      'bat dong san',
      'xuat nhap khau',
      'vertrieb',
      'verkauf',
      'kaufmann',
      'kaufmaennisch',
      'kaufman',
      'kaufmannisch',
      'kundenbetreuung',
      'kundenservice',
      'sachbearbeiter',
      'berater',
      'business analyst',
      'team leader',
    ],
  },
  {
    label: 'Tài chính, Kế toán & Kiểm toán',
    keywords: [
      'finance',
      'tai chinh',
      'finanz',
      'accounting',
      'ke toan',
      'kiem toan',
      'auditor',
      'tax',
      'thue',
      'banking',
      'ngan hang',
      'fintech',
      'credit',
      'credit analysis',
      'kreditsachbearbeiter',
      'investment',
      'dau tu',
      'financial analyst',
      'thu quy',
      'cong no',
      'chief accountant',
      'ke toan truong',
      'buchhaltung',
      'buchhalter',
      'steuer',
      'steuerfachangestellte',
      'controlling',
      'controller',
      'wirtschaftspruefer',
      'bilanzbuchhalter',
    ],
  },
  {
    label: 'Nhân sự, Hành chính & Biên phiên dịch',
    keywords: [
      'hr',
      'human resources',
      'nhan su',
      'tuyen dung',
      'recruiter',
      'recruitment',
      'personalmanager',
      'personalreferent',
      'personalwesen',
      'personalberatung',
      'rekrutierung',
      'talent acquisition',
      'payroll',
      'hanh chinh',
      'admin',
      'tro ly',
      'assistant',
      'van phong',
      'office manager',
      'empfang',
      'sekretariat',
      'legal',
      'phap ly',
      'luat',
      'rechtsanwalt',
      'jurist',
      'interpreter',
      'translator',
      'phien dich',
      'thong dich',
      'korean',
      'japanese',
      'chinese',
      'tieng han',
      'tieng nhat',
      'tieng trung',
    ],
  },
  {
    label: 'Kỹ thuật, Xây dựng & Chuỗi cung ứng',
    keywords: [
      'xay dung',
      'cau duong',
      'thiet ke cau',
      'thiet ke xay dung',
      'bauingenieur',
      'bauleiter',
      'hochbau',
      'elektrotechnik',
      'projektleiter',
      'projektsteuerer',
      'projektmanagement',
      'werkstudent projektmanagement',
      'ingenieur',
      'maschinenbau',
      'versorgungstechnik',
      'haustechnik',
      'anlage',
      'fertigung',
      'techniker',
      'co khi',
      'dien',
      'dien tu',
      'tu dong hoa',
      'ky su',
      'thi cong',
      'cong trinh',
      'kien truc su',
      'giam sat',
      'vat tu',
      'mua hang',
      'einkauf',
      'procurement',
      'purchasing',
      'logistics',
      'logistik',
      'supply chain',
      'chuoi cung ung',
      'kho van',
      'warehouse',
      'operations',
      'san xuat',
      'produktion',
      'manufacturing',
      'qc',
      'phong thi nghiem',
    ],
  },
];

const FALLBACK_CATEGORY = 'Ngành nghề khác';

export const STANDARD_CATEGORY_SET = new Set<string>([
  ...INDUSTRY_TAXONOMY.map((e) => e.label),
  FALLBACK_CATEGORY,
]);

interface IndustryCentroid {
  label: string;
  weights: Map<string, number>;
  norm: number;
}

// Các âm tiết / từ quá chung chung khi tách rời khỏi cụm từ gốc dễ gây nhận nhầm ngành.
const STOP_CENTROID_UNIGRAMS = new Set([
  'tieng',
  'truong',
  'cong',
  'cham',
  'soc',
  'noi',
  'that',
  'san',
  'xuat',
  'mua',
  'hang',
  'ban',
  'vat',
  'tu',
  'thu',
  'quy',
  'giam',
  'sat',
  'thi',
  'tin',
  'phan',
  'mem',
  'an',
  'toan',
  'mat',
  'bao',
  'kien',
  'truc',
  'su',
  'cau',
  'duong',
  'kho',
  'cung',
  'ung',
  'du',
  'lieu',
  'tri',
  'tue',
  'nhan',
  'tao',
  'tro',
  'ly',
  'hanh',
  'chinh',
  'phap',
  'phi',
  'phong',
  'thiet',
  'ke',
  'do',
  'hoa',
  'truyen',
  'thong',
  'hieu',
  'mai',
  'dien',
  'kinh',
  'doanh',
  'khach',
  'bat',
  'dong',
  'xay',
  'dung',
  'ky',
  'ngan',
  'kiem',
  'tai',
  'dau',
  'dau',
  'sang',
  'nghiem',
]);

const { idfMap: IDF_MAP, centroids: CENTROIDS } = (() => {
  const numDocs = INDUSTRY_TAXONOMY.length;
  const df = new Map<string, number>();
  const docTfs: Array<{ label: string; counts: Map<string, number> }> = [];

  for (const entry of INDUSTRY_TAXONOMY) {
    const counts = new Map<string, number>();
    for (const kw of entry.keywords) {
      const normKw = normalizeVietnamese(kw);
      if (!normKw) continue;
      const tokens = normKw.split(' ').filter((tok) => tok.length >= 2);
      if (tokens.length === 1) {
        counts.set(tokens[0], (counts.get(tokens[0]) || 0) + 2);
      } else if (tokens.length >= 2) {
        counts.set(normKw, (counts.get(normKw) || 0) + 3);
        for (let i = 0; i < tokens.length - 1; i += 1) {
          const bg = `${tokens[i]} ${tokens[i + 1]}`;
          counts.set(bg, (counts.get(bg) || 0) + 2);
        }
        for (const tok of tokens) {
          if (!STOP_CENTROID_UNIGRAMS.has(tok)) {
            counts.set(tok, (counts.get(tok) || 0) + 1);
          }
        }
      }
    }
    for (const term of counts.keys()) {
      df.set(term, (df.get(term) || 0) + 1);
    }
    docTfs.push({ label: entry.label, counts });
  }

  const idfMap = new Map<string, number>();
  for (const [term, count] of df.entries()) {
    idfMap.set(term, Math.log((1 + numDocs) / (1 + count)) + 1);
  }

  const centroids: IndustryCentroid[] = docTfs.map(({ label, counts }) => {
    const weights = new Map<string, number>();
    let sq = 0;
    for (const [term, tf] of counts.entries()) {
      const w = tf * (idfMap.get(term) || 1);
      weights.set(term, w);
      sq += w * w;
    }
    return { label, weights, norm: Math.sqrt(sq) || 1 };
  });

  return { idfMap, centroids };
})();

function extractTerms(text: string): string[] {
  const tokens = normalizeVietnamese(text)
    .split(' ')
    .filter((t) => t.length >= 2);
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i += 1) {
    bigrams.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return [...tokens, ...bigrams];
}

/** Phân loại văn bản tuyển dụng vào nhóm ngành chuẩn bằng TF-IDF + Cosine Similarity. */
export function classifyIndustryTfIdf(
  title = '',
  rawCategory = '',
  skills: string[] = [],
): { category: string; confidence: number } {
  const combined = `${rawCategory} ${rawCategory} ${title} ${(skills || []).join(' ')}`.trim();
  const terms = extractTerms(combined);
  if (terms.length === 0) {
    return { category: FALLBACK_CATEGORY, confidence: 0 };
  }

  const tfCounts = new Map<string, number>();
  for (const t of terms) {
    tfCounts.set(t, (tfCounts.get(t) || 0) + 1);
  }

  const qWeights = new Map<string, number>();
  let qSq = 0;
  for (const [term, tf] of tfCounts.entries()) {
    const idf = IDF_MAP.get(term);
    if (idf !== undefined) {
      const w = (1 + Math.log(tf)) * idf;
      qWeights.set(term, w);
      qSq += w * w;
    }
  }

  if (qWeights.size === 0) {
    return { category: FALLBACK_CATEGORY, confidence: 0 };
  }

  const qNorm = Math.sqrt(qSq) || 1;
  let bestLabel = FALLBACK_CATEGORY;
  let bestScore = 0;

  for (const centroid of CENTROIDS) {
    let dot = 0;
    for (const [term, qW] of qWeights.entries()) {
      const cW = centroid.weights.get(term);
      if (cW) dot += qW * cW;
    }
    const sim = dot / (qNorm * centroid.norm);
    if (sim > bestScore) {
      bestScore = sim;
      bestLabel = centroid.label;
    }
  }

  if (bestScore < 0.04) {
    return { category: FALLBACK_CATEGORY, confidence: 0 };
  }
  return { category: bestLabel, confidence: Math.round(bestScore * 10000) / 10000 };
}

export type TrendDirection = 'rising' | 'stable' | 'cooling' | 'insufficient';

export interface TrendComparisonWindow {
  windowDays: number;
  previousStart: string;
  previousEnd: string;
  currentStart: string;
  currentEnd: string;
  previousTotal: number;
  currentTotal: number;
  hasEnoughData: boolean;
  method: 'share_delta_14d';
}

export interface CategoryTrendRow {
  category: string;
  count: number;
  sharePercent: number;
  growthPercent: number | null;
  shareDelta: number | null;
  previousCount: number;
  currentCount: number;
  previousSharePercent: number | null;
  currentSharePercent: number | null;
  trendSlope: number;
  trend: TrendDirection;
  avgSalaryMin: number;
  avgSalaryMax: number;
  topSkills: string[];
}

export interface SourceBreakdownRow {
  source: string;
  count: number;
  sharePercent: number;
  topCategory: string;
}

const WINDOW_DAYS = 14;
const MIN_WINDOW_TOTAL = 10;
const MIN_CATEGORY_WINDOW_SAMPLES = 3;

function addDaysIso(dayStr: string, deltaDays: number): string {
  const [y, m, d] = dayStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function linearRegressionSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i += 1) {
    num += (i - xMean) * (values[i] - yMean);
    den += (i - xMean) * (i - xMean);
  }
  return den > 0 ? Math.round((num / den) * 10000) / 10000 : 0;
}

export function computeIndustryTrendsFromJobs(
  jobs: Array<{
    title?: string;
    category?: string;
    rawCategory?: string;
    skills?: string[];
    salaryMin?: number;
    salaryMax?: number;
    source?: string;
    postedAt?: Date | string;
    scrapedAt?: Date | string;
    createdAt?: Date | string;
  }>,
): {
  categoryTrends: CategoryTrendRow[];
  sourceBreakdown: SourceBreakdownRow[];
  comparisonWindow: TrendComparisonWindow | null;
} {
  const totalJobs = jobs.length;
  if (totalJobs === 0) {
    return { categoryTrends: [], sourceBreakdown: [], comparisonWindow: null };
  }

  const daySet = new Set<string>();
  const resolvedJobs = jobs.map((j) => {
    const storedRaw = (j.rawCategory || '').trim();
    const existingCat = (j.category || '').trim();
    // Không đưa lại nhãn ngành chuẩn hóa cũ vào phần rawCategory để tránh tự khuếch đại lỗi phân loại.
    const rawCat = storedRaw || (existingCat && !STANDARD_CATEGORY_SET.has(existingCat) ? existingCat : '');
    const category = classifyIndustryTfIdf(j.title || '', rawCat, j.skills || []).category;
    const rawDate = j.postedAt || j.scrapedAt || j.createdAt;
    const parsed = rawDate ? new Date(rawDate) : null;
    const dayStr =
      parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString().slice(0, 10) : null;
    if (dayStr) daySet.add(dayStr);
    return { ...j, category, dayStr, source: (j.source || 'jobnet.local').trim() };
  });

  const sortedDays = Array.from(daySet).sort();
  let comparisonWindow: TrendComparisonWindow | null = null;
  const dayTotals = new Map<string, number>();

  if (sortedDays.length > 0) {
    const anchorDate = sortedDays[sortedDays.length - 1];
    const currentEnd = anchorDate;
    const currentStart = addDaysIso(anchorDate, -(WINDOW_DAYS - 1));
    const previousEnd = addDaysIso(anchorDate, -WINDOW_DAYS);
    const previousStart = addDaysIso(anchorDate, -(WINDOW_DAYS * 2 - 1));

    let previousTotal = 0;
    let currentTotal = 0;
    for (const job of resolvedJobs) {
      if (!job.dayStr) continue;
      if (job.dayStr >= previousStart && job.dayStr <= previousEnd) {
        previousTotal += 1;
      } else if (job.dayStr >= currentStart && job.dayStr <= currentEnd) {
        currentTotal += 1;
      }
      if (job.dayStr >= previousStart && job.dayStr <= currentEnd) {
        dayTotals.set(job.dayStr, (dayTotals.get(job.dayStr) || 0) + 1);
      }
    }

    comparisonWindow = {
      windowDays: WINDOW_DAYS,
      previousStart,
      previousEnd,
      currentStart,
      currentEnd,
      previousTotal,
      currentTotal,
      hasEnoughData: previousTotal >= MIN_WINDOW_TOTAL && currentTotal >= MIN_WINDOW_TOTAL,
      method: 'share_delta_14d',
    };
  }

  const windowActiveDays = comparisonWindow
    ? sortedDays.filter(
        (d) => d >= comparisonWindow!.previousStart && d <= comparisonWindow!.currentEnd,
      )
    : [];

  const catBuckets = new Map<
    string,
    {
      count: number;
      minSals: number[];
      maxSals: number[];
      skillCounts: Map<string, number>;
      dayCounts: Map<string, number>;
      previousCount: number;
      currentCount: number;
    }
  >();
  const sourceBuckets = new Map<string, { count: number; catCounts: Map<string, number> }>();

  for (const job of resolvedJobs) {
    let bucket = catBuckets.get(job.category);
    if (!bucket) {
      bucket = {
        count: 0,
        minSals: [],
        maxSals: [],
        skillCounts: new Map(),
        dayCounts: new Map(),
        previousCount: 0,
        currentCount: 0,
      };
      catBuckets.set(job.category, bucket);
    }

    bucket.count += 1;
    if (typeof job.salaryMin === 'number' && job.salaryMin > 0) bucket.minSals.push(job.salaryMin);
    if (typeof job.salaryMax === 'number' && job.salaryMax > 0) bucket.maxSals.push(job.salaryMax);
    for (const sk of job.skills || []) {
      const clean = String(sk).trim();
      if (clean) bucket.skillCounts.set(clean, (bucket.skillCounts.get(clean) || 0) + 1);
    }
    if (job.dayStr) {
      bucket.dayCounts.set(job.dayStr, (bucket.dayCounts.get(job.dayStr) || 0) + 1);
      if (comparisonWindow) {
        if (
          job.dayStr >= comparisonWindow.previousStart &&
          job.dayStr <= comparisonWindow.previousEnd
        ) {
          bucket.previousCount += 1;
        } else if (
          job.dayStr >= comparisonWindow.currentStart &&
          job.dayStr <= comparisonWindow.currentEnd
        ) {
          bucket.currentCount += 1;
        }
      }
    }

    let sBucket = sourceBuckets.get(job.source);
    if (!sBucket) {
      sBucket = { count: 0, catCounts: new Map() };
      sourceBuckets.set(job.source, sBucket);
    }
    sBucket.count += 1;
    sBucket.catCounts.set(job.category, (sBucket.catCounts.get(job.category) || 0) + 1);
  }

  const hasEnoughData = Boolean(comparisonWindow?.hasEnoughData);
  const categoryTrends: CategoryTrendRow[] = [];

  for (const [category, info] of catBuckets.entries()) {
    const sharePercent = round1((info.count / totalJobs) * 100);
    const series = windowActiveDays.map((d) => {
      const dayTotal = dayTotals.get(d) || 0;
      return dayTotal > 0 ? ((info.dayCounts.get(d) || 0) / dayTotal) * 100 : 0;
    });
    const trendSlope = windowActiveDays.length >= 3 ? linearRegressionSlope(series) : 0;

    const previousSharePercent =
      hasEnoughData && comparisonWindow && comparisonWindow.previousTotal > 0
        ? round1((info.previousCount / comparisonWindow.previousTotal) * 100)
        : null;
    const currentSharePercent =
      hasEnoughData && comparisonWindow && comparisonWindow.currentTotal > 0
        ? round1((info.currentCount / comparisonWindow.currentTotal) * 100)
        : null;

    const enoughCategorySamples =
      hasEnoughData && info.previousCount + info.currentCount >= MIN_CATEGORY_WINDOW_SAMPLES;

    const shareDelta =
      enoughCategorySamples && previousSharePercent !== null && currentSharePercent !== null
        ? round1(currentSharePercent - previousSharePercent)
        : null;

    const growthPercent =
      enoughCategorySamples &&
      info.previousCount >= 2 &&
      previousSharePercent !== null &&
      currentSharePercent !== null &&
      previousSharePercent > 0
        ? round1(((currentSharePercent - previousSharePercent) / previousSharePercent) * 100)
        : null;

    let trend: TrendDirection = 'stable';
    if (!enoughCategorySamples) {
      trend = 'insufficient';
    } else if (
      shareDelta !== null &&
      (shareDelta >= 2.0 || (shareDelta >= 1.0 && trendSlope >= 0.15))
    ) {
      trend = 'rising';
    } else if (
      shareDelta !== null &&
      (shareDelta <= -2.0 || (shareDelta <= -1.0 && trendSlope <= -0.15))
    ) {
      trend = 'cooling';
    }

    const topSkills = Array.from(info.skillCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([name]) => name);

    const avgSalaryMin =
      info.minSals.length > 0
        ? Math.round(info.minSals.reduce((a, b) => a + b, 0) / info.minSals.length)
        : 0;
    const avgSalaryMax =
      info.maxSals.length > 0
        ? Math.round(info.maxSals.reduce((a, b) => a + b, 0) / info.maxSals.length)
        : 0;

    categoryTrends.push({
      category,
      count: info.count,
      sharePercent,
      growthPercent,
      shareDelta,
      previousCount: info.previousCount,
      currentCount: info.currentCount,
      previousSharePercent,
      currentSharePercent,
      trendSlope,
      trend,
      avgSalaryMin,
      avgSalaryMax,
      topSkills,
    });
  }

  categoryTrends.sort((a, b) => b.count - a.count || b.sharePercent - a.sharePercent);

  const sourceBreakdown: SourceBreakdownRow[] = Array.from(sourceBuckets.entries())
    .map(([source, info]) => {
      const topEntry = Array.from(info.catCounts.entries()).sort((a, b) => b[1] - a[1])[0];
      return {
        source,
        count: info.count,
        sharePercent: round1((info.count / totalJobs) * 100),
        topCategory: topEntry ? topEntry[0] : FALLBACK_CATEGORY,
      };
    })
    .sort((a, b) => b.count - a.count);

  return { categoryTrends, sourceBreakdown, comparisonWindow };
}
