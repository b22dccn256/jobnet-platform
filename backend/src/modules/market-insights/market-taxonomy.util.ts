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
    ],
  },
  {
    label: 'Marketing & Truyền thông',
    keywords: [
      'marketing',
      'digital marketing',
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
    ],
  },
  {
    label: 'Tài chính, Kế toán & Kiểm toán',
    keywords: [
      'finance',
      'tai chinh',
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
      'talent acquisition',
      'payroll',
      'hanh chinh',
      'admin',
      'tro ly',
      'assistant',
      'van phong',
      'legal',
      'phap ly',
      'luat',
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
      'procurement',
      'purchasing',
      'logistics',
      'supply chain',
      'chuoi cung ung',
      'kho van',
      'warehouse',
      'operations',
      'san xuat',
      'manufacturing',
      'qc',
      'phong thi nghiem',
    ],
  },
];

const FALLBACK_CATEGORY = 'Ngành nghề khác';

interface IndustryCentroid {
  label: string;
  weights: Map<string, number>;
  norm: number;
}

const { idfMap: IDF_MAP, centroids: CENTROIDS } = (() => {
  const numDocs = INDUSTRY_TAXONOMY.length;
  const df = new Map<string, number>();
  const docTfs: Array<{ label: string; counts: Map<string, number> }> = [];

  for (const entry of INDUSTRY_TAXONOMY) {
    const counts = new Map<string, number>();
    for (const kw of entry.keywords) {
      const normKw = normalizeVietnamese(kw);
      if (normKw) {
        counts.set(normKw, (counts.get(normKw) || 0) + (normKw.includes(' ') ? 3 : 2));
      }
      for (const tok of normKw.split(' ')) {
        if (tok.length >= 2) {
          counts.set(tok, (counts.get(tok) || 0) + 1);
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

  if (bestScore < 0.02) {
    return { category: FALLBACK_CATEGORY, confidence: 0 };
  }
  return { category: bestLabel, confidence: Math.round(bestScore * 10000) / 10000 };
}

export interface CategoryTrendRow {
  category: string;
  count: number;
  sharePercent: number;
  growthPercent: number;
  trendSlope: number;
  trend: 'rising' | 'stable' | 'cooling';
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
    skills?: string[];
    salaryMin?: number;
    salaryMax?: number;
    source?: string;
    postedAt?: Date | string;
    scrapedAt?: Date | string;
    createdAt?: Date | string;
  }>,
): { categoryTrends: CategoryTrendRow[]; sourceBreakdown: SourceBreakdownRow[] } {
  const totalJobs = jobs.length;
  if (totalJobs === 0) {
    return { categoryTrends: [], sourceBreakdown: [] };
  }

  const daySet = new Set<string>();
  const resolvedJobs = jobs.map((j) => {
    const rawCat = (j.category || '').trim();
    const category = classifyIndustryTfIdf(j.title || '', rawCat, j.skills || []).category;
    const rawDate = j.postedAt || j.scrapedAt || j.createdAt;
    const parsed = rawDate ? new Date(rawDate) : null;
    const dayStr =
      parsed && !Number.isNaN(parsed.getTime()) ? parsed.toISOString().slice(0, 10) : null;
    if (dayStr) daySet.add(dayStr);
    return { ...j, category, dayStr, source: (j.source || 'jobnet.local').trim() };
  });

  const sortedDays = Array.from(daySet).sort();
  const midpoint = Math.max(1, Math.floor(sortedDays.length / 2));
  const earlyDays = new Set(sortedDays.slice(0, midpoint));
  const recentDays = new Set(sortedDays.length > 1 ? sortedDays.slice(midpoint) : []);

  const catBuckets = new Map<
    string,
    {
      count: number;
      minSals: number[];
      maxSals: number[];
      skillCounts: Map<string, number>;
      dayCounts: Map<string, number>;
      earlyCount: number;
      recentCount: number;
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
        earlyCount: 0,
        recentCount: 0,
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
      if (earlyDays.has(job.dayStr)) bucket.earlyCount += 1;
      else if (recentDays.has(job.dayStr)) bucket.recentCount += 1;
    }

    let sBucket = sourceBuckets.get(job.source);
    if (!sBucket) {
      sBucket = { count: 0, catCounts: new Map() };
      sourceBuckets.set(job.source, sBucket);
    }
    sBucket.count += 1;
    sBucket.catCounts.set(job.category, (sBucket.catCounts.get(job.category) || 0) + 1);
  }

  const categoryTrends: CategoryTrendRow[] = [];
  for (const [category, info] of catBuckets.entries()) {
    const sharePercent = Math.round((info.count / totalJobs) * 1000) / 10;
    const series = sortedDays.map((d) => info.dayCounts.get(d) || 0);
    const trendSlope = linearRegressionSlope(series);
    const growthPercent =
      recentDays.size > 0 && info.earlyCount > 0
        ? Math.min(
            180,
            Math.max(
              -90,
              Math.round(((info.recentCount - info.earlyCount) / info.earlyCount) * 1000) / 10,
            ),
          )
        : recentDays.size > 0 && info.recentCount >= 5
          ? Math.min(45, Math.round(sharePercent * 1.5))
          : 0;

    let trend: 'rising' | 'stable' | 'cooling' = 'stable';
    if (
      (info.count >= 5 && (trendSlope >= 0.08 || growthPercent >= 15)) ||
      (sharePercent >= 18 && growthPercent >= 0)
    ) {
      trend = 'rising';
    } else if (info.earlyCount >= 2 && (trendSlope <= -0.08 || growthPercent <= -15)) {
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
        sharePercent: Math.round((info.count / totalJobs) * 1000) / 10,
        topCategory: topEntry ? topEntry[0] : FALLBACK_CATEGORY,
      };
    })
    .sort((a, b) => b.count - a.count);

  return { categoryTrends, sourceBreakdown };
}
