import { HttpService } from '@nestjs/axios';
import { Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron } from '@nestjs/schedule';
import { Model } from 'mongoose';
import { firstValueFrom } from 'rxjs';
import { JobStatus } from '../../common/enums/job-status.enum';
import { Job, JobDocument } from '../jobs/schemas/jobs.schema';
import { ScrapedJob, ScrapedJobDocument } from '../scraped-jobs/schemas/scraped-jobs.schema';
import {
  CreateMarketInsightDto,
  QueryMarketInsightDto,
  UpdateMarketInsightDto,
} from './dto/market-insight.dto';
import {
  CategoryTrendRow,
  classifyIndustryTfIdf,
  computeIndustryTrendsFromJobs,
  SourceBreakdownRow,
  TrendComparisonWindow,
} from './market-taxonomy.util';
import { MarketInsight, MarketInsightDocument } from './schemas/market-insights.schema';

const COMMON_SKILL_KEYWORDS = [
  'Python',
  'TypeScript',
  'JavaScript',
  'NestJS',
  'Next.js',
  'NodeJS',
  'React',
  'Java',
  'Spring',
  'PHP',
  'Laravel',
  'Go',
  'C#',
  '.NET',
  'MongoDB',
  'PostgreSQL',
  'MySQL',
  'Elasticsearch',
  'Docker',
  'Kubernetes',
  'Redis',
  'AWS',
  'AI',
  'Data',
  'Figma',
  'UI/UX',
  'Marketing',
  'SEO',
  'Sales',
  'Accounting',
  'Excel',
  'HR',
  'Logistics',
];

function extractSkillsQuick(text = ''): string[] {
  const lowered = text.toLowerCase();
  const out: string[] = [];
  for (const sk of COMMON_SKILL_KEYWORDS) {
    const escaped = sk.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`(?<!\\w)${escaped}(?!\\w)`, 'i').test(lowered)) {
      out.push(sk);
    }
  }
  return out;
}

const DEFAULT_FX_RATES = { usd: 25_000, eur: 27_000 };
const FX_CACHE_TTL_MS = 12 * 60 * 60 * 1000;

@Injectable()
export class MarketInsightService {
  private readonly logger = new Logger(MarketInsightService.name);
  private fxCache: { usd: number; eur: number; updatedAt: number } = {
    ...DEFAULT_FX_RATES,
    updatedAt: 0,
  };

  constructor(
    @InjectModel(MarketInsight.name) private readonly model: Model<MarketInsightDocument>,
    @InjectModel(ScrapedJob.name) private readonly scrapedJobModel: Model<ScrapedJobDocument>,
    @InjectModel(Job.name) private readonly jobModel: Model<JobDocument>,
    @Optional() private readonly httpService?: HttpService,
  ) {}

  private computeMedian(values?: number[]): number {
    if (!values || values.length === 0) return 0;
    const sorted = [...values].filter((n) => typeof n === 'number' && !Number.isNaN(n)).sort((a, b) => a - b);
    if (sorted.length === 0) return 0;
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 1
      ? Math.round(sorted[mid])
      : Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }

  private formatSalaryRows(
    rows: Array<{
      _id: string;
      avgMin?: number;
      avgMax?: number;
      minValues?: number[];
      maxValues?: number[];
      count: number;
    }>,
  ) {
    return rows.map((row) => ({
      _id: row._id,
      avgMin: Math.round(row.avgMin || 0),
      avgMax: Math.round(row.avgMax || 0),
      medianMin: row.minValues ? this.computeMedian(row.minValues) : Math.round(row.avgMin || 0),
      medianMax: row.maxValues ? this.computeMedian(row.maxValues) : Math.round(row.avgMax || 0),
      count: row.count,
    }));
  }

  create(dto: CreateMarketInsightDto) {
    return this.model.create({ ...dto, generatedAt: new Date() });
  }

  async findAll(query: QueryMarketInsightDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const filter: Record<string, unknown> = {};
    if (query.type) filter.type = query.type;
    if (query.period?.trim()) filter.period = query.period.trim();

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ generatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.model.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }

  async computeLiveInsights(): Promise<{
    source: string;
    totalAnalyzedJobs: number;
    salary: ReturnType<MarketInsightService['formatSalaryRows']>;
    skills: Array<{ _id: string; count: number }>;
    demand: Array<{ _id: string; count: number }>;
    categoryTrends: CategoryTrendRow[];
    sourceBreakdown: SourceBreakdownRow[];
    comparisonWindow: TrendComparisonWindow | null;
  }> {
    const scrapedCount = await this.scrapedJobModel.countDocuments();
    if (scrapedCount > 0) {
      const [rawSalary, skills, demand, scrapedDocs] = await Promise.all([
        this.scrapedJobModel.aggregate([
          {
            $match: {
              salaryMin: { $gte: 3_000_000, $lte: 200_000_000 },
              salaryMax: { $gte: 3_000_000, $lte: 200_000_000 },
            },
          },
          {
            $group: {
              _id: { $ifNull: ['$category', 'Ngành nghề khác'] },
              avgMin: { $avg: '$salaryMin' },
              avgMax: { $avg: '$salaryMax' },
              minValues: { $push: '$salaryMin' },
              maxValues: { $push: '$salaryMax' },
              count: { $sum: 1 },
            },
          },
          { $sort: { count: -1 } },
        ]),
        this.scrapedJobModel.aggregate([
          { $unwind: '$skills' },
          { $group: { _id: '$skills', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 20 },
        ]),
        this.scrapedJobModel.aggregate([
          { $match: { postedAt: { $ne: null } } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m-%d', date: '$postedAt' } },
              count: { $sum: 1 },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        typeof this.scrapedJobModel.find === 'function'
          ? this.scrapedJobModel
              .find()
              .select('title category rawCategory skills salaryMin salaryMax source postedAt scrapedAt')
              .lean()
              .exec()
          : Promise.resolve([]),
      ]);

      const { categoryTrends, sourceBreakdown, comparisonWindow } = computeIndustryTrendsFromJobs(
        Array.isArray(scrapedDocs) ? scrapedDocs : [],
      );

      return {
        source: 'scraped_jobs',
        totalAnalyzedJobs: scrapedCount,
        salary: this.formatSalaryRows(rawSalary),
        skills,
        demand,
        categoryTrends,
        sourceBreakdown,
        comparisonWindow,
      };
    }

    // Fallback: tổng hợp từ tin đã duyệt nội bộ nếu chưa chạy Crawler
    const [rawSalary, skills, demand, internalJobs] = await Promise.all([
      this.jobModel.aggregate([
        { $match: { status: JobStatus.Approved, salaryMin: { $gt: 0 }, salaryMax: { $gt: 0 } } },
        {
          $lookup: {
            from: 'categories',
            localField: 'category',
            foreignField: '_id',
            as: 'catInfo',
          },
        },
        { $unwind: { path: '$catInfo', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { $ifNull: ['$catInfo.name', 'Ngành nghề khác'] },
            avgMin: { $avg: '$salaryMin' },
            avgMax: { $avg: '$salaryMax' },
            minValues: { $push: '$salaryMin' },
            maxValues: { $push: '$salaryMax' },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),
      this.jobModel.aggregate([
        { $match: { status: JobStatus.Approved } },
        { $unwind: '$skills' },
        { $group: { _id: '$skills', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ]),
      this.jobModel.aggregate([
        { $match: { status: JobStatus.Approved, createdAt: { $ne: null } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      typeof this.jobModel.find === 'function'
        ? this.jobModel
            .find({ status: JobStatus.Approved })
            .populate('category', 'name')
            .select('title category skills salaryMin salaryMax createdAt')
            .lean()
            .exec()
        : Promise.resolve([]),
    ]);

    const normalizedInternal = (Array.isArray(internalJobs) ? internalJobs : []).map((j) => {
      const catName =
        j.category && typeof j.category === 'object'
          ? (j.category as { name?: string }).name
          : undefined;
      return {
        title: j.title,
        category: catName,
        skills: j.skills,
        salaryMin: j.salaryMin,
        salaryMax: j.salaryMax,
        source: 'jobnet.local',
        postedAt: (j as { createdAt?: Date }).createdAt,
      };
    });
    const { categoryTrends, sourceBreakdown, comparisonWindow } =
      computeIndustryTrendsFromJobs(normalizedInternal);

    return {
      source: 'jobs',
      totalAnalyzedJobs: normalizedInternal.length || rawSalary.reduce((s, r) => s + r.count, 0),
      salary: this.formatSalaryRows(rawSalary),
      skills,
      demand,
      categoryTrends,
      sourceBreakdown,
      comparisonWindow,
    };
  }

  private async getExchangeRates(): Promise<{ usd: number; eur: number }> {
    const now = Date.now();
    if (this.fxCache.updatedAt > 0 && now - this.fxCache.updatedAt < FX_CACHE_TTL_MS) {
      return { usd: this.fxCache.usd, eur: this.fxCache.eur };
    }
    try {
      const payload = await this.fetchJson('https://open.er-api.com/v6/latest/USD', 5000);
      const rates = (payload?.rates || {}) as Record<string, unknown>;
      const vndPerUsd = typeof rates.VND === 'number' ? rates.VND : 0;
      const eurPerUsd = typeof rates.EUR === 'number' ? rates.EUR : 0;
      const usd = Math.round(vndPerUsd);
      const eur = eurPerUsd > 0 ? Math.round(vndPerUsd / eurPerUsd) : this.fxCache.eur;
      if (usd >= 20_000 && usd <= 35_000 && eur >= 20_000 && eur <= 35_000) {
        this.fxCache = { usd, eur, updatedAt: now };
        return { usd, eur };
      }
    } catch (error) {
      this.logger.warn(`Exchange rate fetch skipped, using fallback: ${(error as Error).message}`);
    }
    return { usd: this.fxCache.usd, eur: this.fxCache.eur };
  }

  private parseVndFromText(
    raw = '',
    rates: { usd: number; eur: number } = DEFAULT_FX_RATES,
  ): { min?: number; max?: number } {
    const text = raw.toLowerCase().trim();
    if (!text || /thỏa thuận|thoa thuan|competitive|negotiable/i.test(text)) {
      return {};
    }
    const nums = (text.replace(/[,.]/g, '').match(/\d+/g) || []).map(Number).filter(Boolean);
    if (nums.length === 0) return {};
    const isEur = /eur|€/i.test(text);
    const isUsd = /usd|\$/i.test(text);
    const isForeign = isEur || isUsd;
    const isHourly = /\/hr|\/hour|per hour|giờ/i.test(text);
    const isYearly = /\/yr|\/year|annual|năm/i.test(text);
    const fxRate = isEur ? rates.eur : rates.usd;

    const convert = (val: number): number | undefined => {
      let monthly = val;
      if (isForeign) {
        let foreignMonthly = val;
        if (isHourly || val < 250) foreignMonthly = val * 160;
        else if (isYearly || val >= 15_000) foreignMonthly = val / 12;
        monthly = Math.round(foreignMonthly * fxRate);
      } else {
        monthly = val < 1000 ? val * 1_000_000 : val;
      }
      if (monthly < 3_000_000 || monthly > 200_000_000) return undefined;
      return monthly;
    };

    const converted = nums
      .slice(0, 2)
      .map(convert)
      .filter((v): v is number => typeof v === 'number');
    if (converted.length >= 2) {
      return { min: Math.min(converted[0], converted[1]), max: Math.max(converted[0], converted[1]) };
    }
    return converted.length === 1 ? { min: converted[0] } : {};
  }

  private async fetchJson(url: string, timeoutMs = 12000): Promise<Record<string, unknown>> {
    if (this.httpService) {
      const res = await firstValueFrom(
        this.httpService.get<Record<string, unknown>>(url, {
          timeout: timeoutMs,
          headers: { 'User-Agent': 'JobNetStudentProject/1.0' },
        }),
      );
      return res.data;
    }
    const res = await fetch(url, {
      headers: { 'User-Agent': 'JobNetStudentProject/1.0' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    return (await res.json()) as Record<string, unknown>;
  }

  /**
   * Thu thập dữ liệu tin tuyển dụng công khai từ các trang tham khảo (TopDev VN, Remotive, Arbeitnow),
   * chuẩn hóa ngành bằng TF-IDF Cosine Similarity, chống trùng sourceUrl và tính lại toàn bộ chỉ số xu hướng.
   */
  async syncFromPublicSources(pagesPerSource = 2) {
    const pages = Math.max(1, Math.min(4, pagesPerSource));
    const rates = await this.getExchangeRates();
    const collected: Array<{
      source: string;
      sourceUrl: string;
      title: string;
      company: string;
      location: string;
      salaryMin?: number;
      salaryMax?: number;
      skills: string[];
      category: string;
      rawCategory?: string;
      postedAt?: Date;
    }> = [];

    const sourceStats: Record<string, number> = {
      'topdev.vn': 0,
      'remotive.com': 0,
      'arbeitnow.com': 0,
    };

    const tasks: Array<Promise<void>> = [];

    // 1. Nguồn Việt Nam đa ngành: TopDev Public v2 API
    for (let p = 1; p <= pages; p += 1) {
      tasks.push(
        this.fetchJson(
          `https://api.topdev.vn/td/v2/jobs?fields%5Bjob%5D=id,title,skills_str,job_types_str,salary,published,detail_url,company,addresses&page=${p}&limit=40`,
        )
          .then((payload) => {
            const rows = Array.isArray(payload?.data) ? payload.data : [];
            for (const row of rows as Array<Record<string, unknown>>) {
              const title = String(row.title || '').trim();
              const sourceUrl = String(row.detail_url || '').trim();
              if (!title || !sourceUrl) continue;
              const rawSkills = String(row.skills_str || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
              const skills = rawSkills.length > 0 ? rawSkills : extractSkillsQuick(title);
              const sal = (row.salary || {}) as Record<string, unknown>;
              const salMin =
                typeof sal.min_filter === 'number' && sal.min_filter > 0
                  ? sal.min_filter
                  : undefined;
              const salMax =
                typeof sal.max_filter === 'number' && sal.max_filter > 0
                  ? sal.max_filter
                  : undefined;
              const pub = (row.published || {}) as Record<string, unknown>;
              let postedAt: Date | undefined;
              if (typeof pub.date === 'string') {
                const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(pub.date.trim());
                if (m) {
                  postedAt = new Date(Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1])));
                }
              }
              const comp = (row.company || {}) as Record<string, unknown>;
              const addr = (row.addresses || {}) as Record<string, unknown>;
              collected.push({
                source: 'topdev.vn',
                sourceUrl,
                title,
                company: String(comp.display_name || '').trim(),
                location: String(addr.address_region_list || 'Việt Nam').trim(),
                salaryMin: salMin,
                salaryMax: salMax,
                skills,
                rawCategory: '',
                category: classifyIndustryTfIdf(title, '', skills).category,
                postedAt,
              });
              sourceStats['topdev.vn'] += 1;
            }
          })
          .catch((err: Error) => {
            this.logger.warn(`TopDev sync page ${p} skipped: ${err.message}`);
          }),
      );
    }

    // 2. Nguồn Remote quốc tế đa ngành: Remotive Public API
    tasks.push(
      this.fetchJson('https://remotive.com/api/remote-jobs?limit=60')
        .then((payload) => {
          const rows = Array.isArray(payload?.jobs) ? payload.jobs : [];
          for (const row of rows as Array<Record<string, unknown>>) {
            const title = String(row.title || '').trim();
            const sourceUrl = String(row.url || '').trim();
            if (!title || !sourceUrl) continue;
            const tags = Array.isArray(row.tags)
              ? row.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
              : [];
            const skills = tags.length > 0 ? tags : extractSkillsQuick(title);
            const rawCategory = String(row.category || '').trim();
            const salParsed = this.parseVndFromText(String(row.salary || ''), rates);
            const parsedDate = row.publication_date
              ? new Date(String(row.publication_date))
              : undefined;
            collected.push({
              source: 'remotive.com',
              sourceUrl,
              title,
              company: String(row.company_name || '').trim(),
              location: String(row.candidate_required_location || 'Remote').trim(),
              salaryMin: salParsed.min,
              salaryMax: salParsed.max,
              skills,
              rawCategory,
              category: classifyIndustryTfIdf(title, rawCategory, skills).category,
              postedAt:
                parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : undefined,
            });
            sourceStats['remotive.com'] += 1;
          }
        })
        .catch((err: Error) => {
          this.logger.warn(`Remotive sync skipped: ${err.message}`);
        }),
    );

    // 3. Nguồn việc làm công khai: Arbeitnow Public Job Board API
    tasks.push(
      this.fetchJson('https://www.arbeitnow.com/api/job-board-api?page=1')
        .then((payload) => {
          const rows = Array.isArray(payload?.data) ? payload.data.slice(0, 50) : [];
          for (const row of rows as Array<Record<string, unknown>>) {
            const title = String(row.title || '').trim();
            const sourceUrl = String(row.url || '').trim();
            if (!title || !sourceUrl) continue;
            const tags = Array.isArray(row.tags)
              ? row.tags.map((t) => String(t).trim()).filter(Boolean)
              : [];
            const quick = extractSkillsQuick(title);
            const skills = quick.length > 0 ? quick : tags.slice(0, 5);
            const createdTs = typeof row.created_at === 'number' ? row.created_at : undefined;
            collected.push({
              source: 'arbeitnow.com',
              sourceUrl,
              title,
              company: String(row.company_name || '').trim(),
              location: String(row.location || 'Remote').trim(),
              skills,
              rawCategory: '',
              category: classifyIndustryTfIdf(title, tags.join(' '), skills).category,
              postedAt: createdTs ? new Date(createdTs * 1000) : undefined,
            });
            sourceStats['arbeitnow.com'] += 1;
          }
        })
        .catch((err: Error) => {
          this.logger.warn(`Arbeitnow sync skipped: ${err.message}`);
        }),
    );

    await Promise.allSettled(tasks);

    const now = new Date();
    if (collected.length > 0) {
      await this.scrapedJobModel.bulkWrite(
        collected.map((item) => {
          const { salaryMin, salaryMax, ...rest } = item;
          const setDoc: Record<string, unknown> = { ...rest, scrapedAt: now };
          const unsetDoc: Record<string, 1> = {};
          if (typeof salaryMin === 'number') setDoc.salaryMin = salaryMin;
          else unsetDoc.salaryMin = 1;
          if (typeof salaryMax === 'number') setDoc.salaryMax = salaryMax;
          else unsetDoc.salaryMax = 1;

          const updateOp: Record<string, unknown> = { $set: setDoc };
          if (Object.keys(unsetDoc).length > 0) updateOp.$unset = unsetDoc;

          return {
            updateOne: {
              filter: { sourceUrl: item.sourceUrl },
              update: updateOp,
              upsert: true,
            },
          };
        }),
        { ordered: false },
      );
    }

    const overview = await this.recalculate();
    return {
      syncedCount: collected.length,
      sourceStats,
      ...overview,
    };
  }

  @Cron('0 3 * * 1')
  async scheduledMarketSync() {
    try {
      const res = await this.syncFromPublicSources(2);
      this.logger.log(`Weekly market sync complete: ${res.syncedCount} external jobs indexed`);
    } catch (error) {
      this.logger.warn(`Weekly market sync failed: ${(error as Error).message}`);
    }
  }

  private getIsoWeekPeriod(date: Date): string {
    const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const dayNum = utc.getUTCDay() || 7;
    utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
    return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  async recalculate() {
    const now = new Date();
    const period = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const weekPeriod = this.getIsoWeekPeriod(now);
    const computed = await this.computeLiveInsights();

    const pairs: Array<[string, unknown]> = [
      ['salary_by_category', computed.salary],
      ['hot_skills', computed.skills],
      ['demand_trend', computed.demand],
      ['category_trends', computed.categoryTrends],
      ['source_breakdown', computed.sourceBreakdown],
      ['trend_window', computed.comparisonWindow],
    ];

    for (const [type, data] of pairs) {
      await this.model.findOneAndUpdate(
        { type, period },
        { $set: { data, generatedAt: now } },
        { upsert: true, new: true },
      );
    }

    await this.model.findOneAndUpdate(
      { type: 'weekly_snapshot', period: weekPeriod },
      {
        $set: {
          data: {
            capturedAt: now.toISOString(),
            totalAnalyzedJobs: computed.totalAnalyzedJobs,
            comparisonWindow: computed.comparisonWindow,
            categoryShares: computed.categoryTrends.map((c) => ({
              category: c.category,
              count: c.count,
              sharePercent: c.sharePercent,
            })),
          },
          generatedAt: now,
        },
      },
      { upsert: true, new: true },
    );

    return {
      period,
      weekPeriod,
      source: computed.source,
      totalAnalyzedJobs: computed.totalAnalyzedJobs,
      salaryByCategory: computed.salary,
      hotSkills: computed.skills,
      demandTrend: computed.demand,
      categoryTrends: computed.categoryTrends,
      sourceBreakdown: computed.sourceBreakdown,
      comparisonWindow: computed.comparisonWindow,
    };
  }

  async getOverview() {
    const [salaryDoc, skillsDoc, demandDoc, catTrendDoc, sourceDoc, trendWindowDoc, weeklyDocs] =
      await Promise.all([
        this.model.findOne({ type: 'salary_by_category' }).sort({ generatedAt: -1 }).lean().exec(),
        this.model.findOne({ type: 'hot_skills' }).sort({ generatedAt: -1 }).lean().exec(),
        this.model.findOne({ type: 'demand_trend' }).sort({ generatedAt: -1 }).lean().exec(),
        this.model.findOne({ type: 'category_trends' }).sort({ generatedAt: -1 }).lean().exec(),
        this.model.findOne({ type: 'source_breakdown' }).sort({ generatedAt: -1 }).lean().exec(),
        this.model.findOne({ type: 'trend_window' }).sort({ generatedAt: -1 }).lean().exec(),
        typeof this.model.find === 'function'
          ? this.model
              .find({ type: 'weekly_snapshot' })
              .sort({ period: -1 })
              .limit(8)
              .lean()
              .exec()
          : Promise.resolve([]),
      ]);

    const weeklyHistory = Array.isArray(weeklyDocs)
      ? weeklyDocs
          .map((doc) => ({
            period: doc.period,
            ...(doc.data && typeof doc.data === 'object' ? doc.data : {}),
          }))
          .reverse()
      : [];

    if (salaryDoc && skillsDoc && demandDoc && catTrendDoc && sourceDoc && trendWindowDoc) {
      const trends = (catTrendDoc.data || []) as CategoryTrendRow[];
      const totalAnalyzedJobs = trends.reduce((sum, r) => sum + (r.count || 0), 0);
      return {
        source: 'market_insights',
        period: salaryDoc.period,
        totalAnalyzedJobs,
        salaryByCategory: salaryDoc.data || [],
        hotSkills: skillsDoc.data || [],
        demandTrend: demandDoc.data || [],
        categoryTrends: trends,
        sourceBreakdown: (sourceDoc.data || []) as SourceBreakdownRow[],
        comparisonWindow: (trendWindowDoc.data || null) as TrendComparisonWindow | null,
        weeklyHistory,
      };
    }

    const live = await this.computeLiveInsights();
    return {
      source: live.source,
      period: new Date().toISOString().slice(0, 7),
      totalAnalyzedJobs: live.totalAnalyzedJobs,
      salaryByCategory: salaryDoc?.data || live.salary,
      hotSkills: skillsDoc?.data || live.skills,
      demandTrend: demandDoc?.data || live.demand,
      categoryTrends:
        trendWindowDoc && catTrendDoc?.data
          ? (catTrendDoc.data as CategoryTrendRow[])
          : live.categoryTrends,
      sourceBreakdown:
        trendWindowDoc && sourceDoc?.data
          ? (sourceDoc.data as SourceBreakdownRow[])
          : live.sourceBreakdown,
      comparisonWindow: live.comparisonWindow,
      weeklyHistory,
    };
  }

  async findOne(id: string) {
    const doc = await this.model.findById(id).exec();
    if (!doc) throw new NotFoundException('Không tìm thấy dữ liệu thống kê thị trường');
    return doc;
  }

  async update(id: string, dto: UpdateMarketInsightDto) {
    const cleanData = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    const doc = await this.model.findByIdAndUpdate(id, cleanData, { new: true }).exec();
    if (!doc) throw new NotFoundException('Không tìm thấy dữ liệu thống kê thị trường');
    return doc;
  }

  async remove(id: string) {
    const doc = await this.model.findByIdAndDelete(id).exec();
    if (!doc) throw new NotFoundException('Không tìm thấy dữ liệu thống kê thị trường');
    return { deleted: true };
  }
}
