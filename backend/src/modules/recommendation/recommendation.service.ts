import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { JobStatus } from '../../common/enums/job-status.enum';
import { Role } from '../../common/enums/role.enum';
import { AuthUserPayload } from '../../common/interfaces/auth-user.interface';
import { normalizeVietnamese } from '../../common/utils/string.util';
import { Job, JobDocument } from '../jobs/schemas/jobs.schema';
import { Course, CourseDocument } from '../profile/courses/schemas/courses.schema';
import { Education, EducationDocument } from '../profile/educations/schemas/educations.schema';
import { Language, LanguageDocument } from '../profile/languages/schemas/languages.schema';
import { Project, ProjectDocument } from '../profile/projects/schemas/projects.schema';
import {
  WorkExperience,
  WorkExperienceDocument,
} from '../profile/work-experiences/schemas/work-experiences.schema';
import {
  isCandidateSuggestionPackage,
  isProCustomWeightsPackage,
  RecruiterPremiumService,
} from '../recruiter-premium/recruiter-premium.service';
import { User, UserDocument } from '../users/schemas/users.schema';
import { UpdateScoringWeightsDto } from './dto/scoring-weights.dto';
import {
  DEFAULT_SCORE_WEIGHTS,
  normalizeWeightsTo105,
  sanitizeExactWeights,
  SCORE_KEYS,
  ScoreBreakdown,
  sumScoreWeights,
  TOTAL_SCORE_BUDGET,
} from './scoring-weights.util';

export {
  DEFAULT_SCORE_WEIGHTS,
  normalizeWeightsTo105,
  sanitizeExactWeights,
  SCORE_KEYS,
  ScoreBreakdown,
  sumScoreWeights,
  TOTAL_SCORE_BUDGET,
};

export interface CandidateProfileBundle {
  user: {
    _id: unknown;
    email: string;
    fullName?: string;
    phone?: string;
    avatar?: string;
    isVerified?: boolean;
    bio?: string;
    skills?: string[];
    desiredTitle?: string;
    desiredLevel?: string;
    desiredSalaryMin?: number;
    desiredLocation?: string;
    cvUrl?: string;
  };
  educations: Array<{ school?: string; major?: string; degree?: string }>;
  workExperiences: Array<{
    position?: string;
    company?: string;
    startDate?: Date | string;
    endDate?: Date | string;
    description?: string;
  }>;
  projects: Array<{ name?: string; description?: string; technologies?: string[] }>;
  coursesCount: number;
  languagesCount: number;
}

export interface JobScoringInput {
  _id?: unknown;
  title?: string;
  requirements?: string;
  skills?: string[];
  location?: string;
  workMode?: string;
  level?: string;
  education?: string;
  salaryMin?: number;
  salaryMax?: number;
  scoringWeights?: Partial<ScoreBreakdown>;
}

export const TOTAL_SCORE_CAP = TOTAL_SCORE_BUDGET;

const LEVEL_RANK: Record<string, number> = {
  intern: 0,
  junior: 1,
  middle: 2,
  senior: 3,
};

const EXPECTED_YEARS_BY_LEVEL: Record<string, number> = {
  intern: 0,
  junior: 1,
  middle: 2,
  senior: 4,
};

@Injectable()
export class RecommendationService {
  constructor(
    @InjectModel(Job.name) private readonly jobModel: Model<JobDocument>,
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Education.name) private readonly educationModel: Model<EducationDocument>,
    @InjectModel(WorkExperience.name)
    private readonly workExperienceModel: Model<WorkExperienceDocument>,
    @InjectModel(Project.name) private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Language.name) private readonly languageModel: Model<LanguageDocument>,
    private readonly recruiterPremiumService: RecruiterPremiumService,
  ) {}

  classify(percent: number): 'EXCELLENT' | 'GOOD' | 'FAIR' | 'WEAK' {
    if (percent >= 85) return 'EXCELLENT';
    if (percent >= 65) return 'GOOD';
    if (percent >= 45) return 'FAIR';
    return 'WEAK';
  }

  normalize(text = ''): string {
    return normalizeVietnamese(text);
  }

  canPackageCustomizeWeights(pkg?: unknown): boolean {
    return isProCustomWeightsPackage(pkg);
  }

  private async resolveCompanyAccess(companyId?: Types.ObjectId | null): Promise<{
    active: boolean;
    canSuggestCandidates: boolean;
    canCustomizeWeights: boolean;
  }> {
    if (!companyId) {
      return { active: false, canSuggestCandidates: false, canCustomizeWeights: false };
    }
    const svc = this.recruiterPremiumService as RecruiterPremiumService & {
      getCompanyEntitlements?: RecruiterPremiumService['getCompanyEntitlements'];
    };
    if (typeof svc.getCompanyEntitlements === 'function') {
      const ent = await svc.getCompanyEntitlements(companyId);
      return {
        active: ent.active,
        canSuggestCandidates: ent.canSuggestCandidates,
        canCustomizeWeights: ent.canCustomizeWeights,
      };
    }
    const activeSub = await this.recruiterPremiumService.findActiveByCompany(companyId);
    if (!activeSub) {
      return { active: false, canSuggestCandidates: false, canCustomizeWeights: false };
    }
    return {
      active: true,
      canSuggestCandidates: activeSub.package ? isCandidateSuggestionPackage(activeSub.package) : true,
      canCustomizeWeights: isProCustomWeightsPackage(activeSub.package),
    };
  }

  sanitizeWeights(raw?: Partial<Record<keyof ScoreBreakdown, unknown>> | null): ScoreBreakdown {
    return normalizeWeightsTo105(raw);
  }

  private tokenize(text = ''): string[] {
    return this.normalize(text)
      .split(' ')
      .filter((token) => token.length >= 2);
  }

  private calculateTotalExperienceYears(
    experiences: CandidateProfileBundle['workExperiences'],
  ): number {
    let fallbackMonths = 0;
    const intervals: Array<{ start: number; end: number }> = [];
    const now = Date.now();

    for (const exp of experiences) {
      if (!exp.startDate) {
        fallbackMonths += 6;
        continue;
      }
      const start = new Date(exp.startDate).getTime();
      const end = exp.endDate ? new Date(exp.endDate).getTime() : now;
      if (!Number.isNaN(start) && !Number.isNaN(end) && end >= start) {
        intervals.push({ start, end });
      }
    }

    if (intervals.length === 0) {
      return fallbackMonths / 12;
    }

    intervals.sort((a, b) => a.start - b.start || a.end - b.end);
    const merged: Array<{ start: number; end: number }> = [{ ...intervals[0] }];
    for (let i = 1; i < intervals.length; i += 1) {
      const prev = merged[merged.length - 1];
      const cur = intervals[i];
      if (cur.start <= prev.end) {
        prev.end = Math.max(prev.end, cur.end);
      } else {
        merged.push({ ...cur });
      }
    }

    const msPerMonth = 1000 * 60 * 60 * 24 * 30.4375;
    const mergedMonths = merged.reduce(
      (sum, span) => sum + Math.max(1, (span.end - span.start) / msPerMonth),
      0,
    );
    return (mergedMonths + fallbackMonths) / 12;
  }

  /**
   * Thuật toán chấm điểm ứng viên (mặc định 105 điểm, hỗ trợ trọng số tùy chỉnh theo gói Pro):
   * kỹ năng 35 | kinh nghiệm 25 | cấp độ 10 | dự án 10 | chức danh 5 |
   * lương 5 | địa điểm 5 | học vấn 5 | chất lượng hồ sơ 5
   */
  scoreCandidateForJob(
    job: JobScoringInput,
    bundle: CandidateProfileBundle,
    customWeights?: Partial<ScoreBreakdown> | null,
  ) {
    const { user, educations, workExperiences, projects } = bundle;
    const weights = customWeights ? this.sanitizeWeights(customWeights) : DEFAULT_SCORE_WEIGHTS;

    // 1. Kỹ năng (cơ sở 35 điểm)
    const candidateSkillsNorm = new Set<string>(
      [
        ...(user.skills || []),
        ...projects.flatMap((p) => p.technologies || []),
      ]
        .map((s) => this.normalize(s))
        .filter(Boolean),
    );
    const candidateSkillCorpus = this.normalize(
      [
        ...(user.skills || []),
        ...projects.flatMap((p) => [p.name || '', ...(p.technologies || [])]),
        ...workExperiences.map((w) => `${w.position || ''} ${w.description || ''}`),
      ].join(' '),
    );
    const jobSkills = (job.skills || []).map((s) => this.normalize(s)).filter(Boolean);
    let skillsScore = 20;
    if (jobSkills.length > 0) {
      const matchedCount = jobSkills.filter(
        (js) => candidateSkillsNorm.has(js) || candidateSkillCorpus.includes(js),
      ).length;
      skillsScore = Math.round((matchedCount / jobSkills.length) * 35);
    }

    // 2. Kinh nghiệm (cơ sở 25 điểm)
    const expYears = this.calculateTotalExperienceYears(workExperiences);
    const expectedYears = EXPECTED_YEARS_BY_LEVEL[job.level || 'junior'] ?? 1;
    let yearsPoints = 0;
    if (expectedYears === 0) {
      yearsPoints = workExperiences.length > 0 ? 18 : 14;
    } else {
      yearsPoints = Math.min(18, Math.round((expYears / expectedYears) * 18));
    }
    const jobTitleTokens = new Set(this.tokenize(`${job.title || ''} ${job.requirements || ''}`));
    const expTokens = this.tokenize(
      workExperiences.map((w) => `${w.position || ''} ${w.description || ''}`).join(' '),
    );
    const expOverlap = expTokens.filter((t) => jobTitleTokens.has(t)).length;
    const relevancePoints = workExperiences.length > 0 ? Math.min(7, expOverlap * 2 + 1) : 0;
    const experienceScore = Math.min(25, yearsPoints + relevancePoints);

    // 3. Cấp độ (cơ sở 10 điểm)
    let levelScore = 4;
    if (user.desiredLevel && job.level) {
      const diff = Math.abs(
        (LEVEL_RANK[user.desiredLevel] ?? 1) - (LEVEL_RANK[job.level] ?? 1),
      );
      levelScore = diff === 0 ? 10 : diff === 1 ? 6 : 2;
    }

    // 4. Dự án (cơ sở 10 điểm)
    const baseProjectPoints = Math.min(2, projects.length) * 3;
    const projectTechs = projects
      .flatMap((p) => p.technologies || [])
      .map((t) => this.normalize(t));
    const projectMatches = jobSkills.filter((js) =>
      projectTechs.some((pt) => pt.includes(js) || js.includes(pt)),
    ).length;
    const projectBonus =
      projects.length === 0
        ? 0
        : jobSkills.length > 0
          ? Math.min(
              4,
              Math.round((projectMatches / jobSkills.length) * 4) + (projectMatches > 0 ? 1 : 0),
            )
          : 2;
    const projectsScore = Math.min(10, baseProjectPoints + projectBonus);

    // 5. Chức danh (cơ sở 5 điểm)
    let titleScore = 0;
    if (user.desiredTitle && job.title) {
      const targetTokens = new Set(this.tokenize(job.title));
      const candidateTitleTokens = this.tokenize(user.desiredTitle);
      if (targetTokens.size > 0 && candidateTitleTokens.length > 0) {
        const matches = candidateTitleTokens.filter((t) => targetTokens.has(t)).length;
        titleScore = Math.min(5, Math.round((matches / Math.min(targetTokens.size, 3)) * 5));
      }
    }

    // 6. Mức lương (cơ sở 5 điểm)
    let salaryScore = 5;
    const jobCap = job.salaryMax || job.salaryMin;
    if (user.desiredSalaryMin && jobCap) {
      if (user.desiredSalaryMin <= jobCap) {
        salaryScore = 5;
      } else if (user.desiredSalaryMin <= jobCap * 1.2) {
        salaryScore = 3;
      } else {
        salaryScore = 0;
      }
    }

    // 7. Địa điểm (cơ sở 5 điểm)
    let locationScore = 2;
    if (job.workMode === 'remote') {
      locationScore = 5;
    } else if (user.desiredLocation && job.location) {
      const candLoc = this.normalize(user.desiredLocation);
      const jobLoc = this.normalize(job.location);
      locationScore = candLoc.includes(jobLoc) || jobLoc.includes(candLoc) ? 5 : 0;
    }

    // 8. Học vấn (cơ sở 5 điểm)
    let educationScore = 0;
    if (educations.length > 0) {
      educationScore = 3;
      const jobEdu = this.normalize(job.education || '');
      const eduText = this.normalize(
        educations.map((e) => `${e.degree || ''} ${e.major || ''}`).join(' '),
      );
      if (
        !jobEdu ||
        eduText.includes(jobEdu) ||
        (jobEdu.includes('dai hoc') && eduText.includes('ky su'))
      ) {
        educationScore = 5;
      }
    }

    // 9. Chất lượng hồ sơ (cơ sở 5 điểm)
    const qualityChecks = [
      Boolean(user.avatar),
      Boolean(user.bio),
      Boolean(user.isVerified),
      workExperiences.length > 0 || projects.length > 0,
      Boolean(user.skills && user.skills.length > 0) && educations.length > 0,
    ];
    const profileQualityScore = qualityChecks.filter(Boolean).length;

    const rawBreakdown: ScoreBreakdown = {
      skills: skillsScore,
      experience: experienceScore,
      level: levelScore,
      projects: projectsScore,
      title: titleScore,
      salary: salaryScore,
      location: locationScore,
      education: educationScore,
      profileQuality: profileQualityScore,
    };

    const breakdown: ScoreBreakdown = { ...rawBreakdown };
    for (const key of SCORE_KEYS) {
      const baseMax = DEFAULT_SCORE_WEIGHTS[key];
      const targetMax = weights[key];
      breakdown[key] =
        targetMax === baseMax ? rawBreakdown[key] : Math.round((rawBreakdown[key] / baseMax) * targetMax);
    }

    const maxScore = SCORE_KEYS.reduce((sum, key) => sum + weights[key], 0);
    const totalScore = SCORE_KEYS.reduce((sum, key) => sum + breakdown[key], 0);
    const percent = maxScore > 0 ? Math.min(100, Math.round((totalScore / maxScore) * 100)) : 0;

    return {
      totalScore,
      maxScore,
      percent,
      rank: this.classify(percent),
      breakdown,
    };
  }

  private async loadCandidateBundles(candidateIds?: Types.ObjectId[]): Promise<CandidateProfileBundle[]> {
    const userFilter: Record<string, unknown> = { role: Role.Candidate, isActive: true };
    if (candidateIds) {
      userFilter._id = { $in: candidateIds };
    }

    const usersPromise = this.userModel
      .find(userFilter)
      .select(
        'email fullName phone avatar isVerified bio skills desiredTitle desiredLevel desiredSalaryMin desiredLocation cvUrl',
      )
      .lean()
      .exec();

    const loadProfiles = (ids: Types.ObjectId[]) =>
      Promise.all([
        this.educationModel.find({ user: { $in: ids } }).lean().exec(),
        this.workExperienceModel.find({ user: { $in: ids } }).lean().exec(),
        this.projectModel.find({ user: { $in: ids } }).lean().exec(),
        this.courseModel.find({ user: { $in: ids } }).select('user').lean().exec(),
        this.languageModel.find({ user: { $in: ids } }).select('user').lean().exec(),
      ]);

    // Khi đã biết trước danh sách ứng viên, tải hồ sơ song song với bảng users (1 round-trip thay vì 2).
    let users: Awaited<typeof usersPromise>;
    let profileRows: Awaited<ReturnType<typeof loadProfiles>>;
    if (candidateIds && candidateIds.length > 0) {
      [users, profileRows] = await Promise.all([usersPromise, loadProfiles(candidateIds)]);
    } else {
      users = await usersPromise;
      if (users.length === 0) return [];
      profileRows = await loadProfiles(users.map((u) => u._id as Types.ObjectId));
    }

    if (users.length === 0) return [];
    const [educations, workExperiences, projects, courses, languages] = profileRows;

    const groupByUser = <T extends { user: unknown }>(rows: T[]) => {
      const map = new Map<string, T[]>();
      for (const row of rows) {
        const key = String(row.user);
        const list = map.get(key) || [];
        list.push(row);
        map.set(key, list);
      }
      return map;
    };

    const eduMap = groupByUser(educations);
    const expMap = groupByUser(workExperiences);
    const projMap = groupByUser(projects);
    const courseMap = groupByUser(courses);
    const langMap = groupByUser(languages);

    return users.map((user) => {
      const uid = String(user._id);
      return {
        user,
        educations: eduMap.get(uid) || [],
        workExperiences: expMap.get(uid) || [],
        projects: projMap.get(uid) || [],
        coursesCount: (courseMap.get(uid) || []).length,
        languagesCount: (langMap.get(uid) || []).length,
      };
    });
  }

  async recommendCandidates(
    jobId: string,
    actor: AuthUserPayload,
    page = 1,
    limit = 10,
  ) {
    const job = await this.jobModel.findById(jobId).populate('company', 'user name').lean().exec();
    if (!job) throw new NotFoundException('Không tìm thấy tin tuyển dụng');

    let canCustomizeWeights = actor.role === Role.Admin;

    if (actor.role !== Role.Admin) {
      const ownerId = (job.company as unknown as { user?: Types.ObjectId })?.user;
      if (!ownerId || String(ownerId) !== actor.userId) {
        throw new ForbiddenException('Bạn không có quyền xem gợi ý ứng viên cho tin này');
      }

      const companyId = (job.company as unknown as { _id?: Types.ObjectId })?._id;
      const access = await this.resolveCompanyAccess(companyId);
      if (!access.active) {
        throw new ForbiddenException(
          'Tính năng gợi ý ứng viên yêu cầu gói dịch vụ nhà tuyển dụng đang hoạt động (từ Gói Tăng Tốc Tuyển Dụng hoặc Gói Doanh Nghiệp Pro).',
        );
      }
      if (!access.canSuggestCandidates) {
        throw new ForbiddenException(
          'Gói dịch vụ hiện tại chưa bao gồm Gợi ý ứng viên thông minh (105đ). Vui lòng nâng cấp lên Gói Tăng Tốc Tuyển Dụng hoặc Gói Doanh Nghiệp Pro.',
        );
      }
      canCustomizeWeights = access.canCustomizeWeights;
    }

    const hasSavedCustom =
      canCustomizeWeights &&
      Boolean(job.scoringWeights && Object.keys(job.scoringWeights).length > 0);
    const effectiveWeights = hasSavedCustom
      ? this.sanitizeWeights(job.scoringWeights as Partial<ScoreBreakdown>)
      : { ...DEFAULT_SCORE_WEIGHTS };
    const maxScore = SCORE_KEYS.reduce((sum, key) => sum + effectiveWeights[key], 0);

    const bundles = await this.loadCandidateBundles();
    const scored = bundles
      .map((bundle) => {
        const scoreResult = this.scoreCandidateForJob(job, bundle, effectiveWeights);
        return {
          candidate: bundle.user,
          ...scoreResult,
        };
      })
      .sort((a, b) => b.percent - a.percent || b.totalScore - a.totalScore);

    const total = scored.length;
    const items = scored.slice((page - 1) * limit, page * limit);
    return {
      jobId,
      page,
      limit,
      total,
      canCustomizeWeights,
      isCustomApplied: hasSavedCustom,
      weights: effectiveWeights,
      defaultWeights: DEFAULT_SCORE_WEIGHTS,
      maxScore,
      items,
    };
  }

  async updateJobWeights(
    jobId: string,
    actor: AuthUserPayload,
    dto: UpdateScoringWeightsDto,
  ) {
    const job = await this.jobModel.findById(jobId).populate('company', 'user name').lean().exec();
    if (!job) throw new NotFoundException('Không tìm thấy tin tuyển dụng');

    if (actor.role !== Role.Admin) {
      const ownerId = (job.company as unknown as { user?: Types.ObjectId })?.user;
      if (!ownerId || String(ownerId) !== actor.userId) {
        throw new ForbiddenException('Bạn không có quyền cấu hình tin tuyển dụng này');
      }

      const companyId = (job.company as unknown as { _id?: Types.ObjectId })?._id;
      const access = await this.resolveCompanyAccess(companyId);
      if (!access.active || !access.canCustomizeWeights) {
        throw new ForbiddenException(
          'Tính năng tùy chỉnh đầu điểm 9 tiêu chí chỉ dành cho gói cao cấp (Doanh Nghiệp Pro). Vui lòng nâng cấp gói dịch vụ để mở khóa.',
        );
      }
    }

    if (dto.reset) {
      await this.jobModel.findByIdAndUpdate(jobId, { $unset: { scoringWeights: 1 } }).exec();
      return this.recommendCandidates(jobId, actor, 1, 20);
    }

    const base =
      job.scoringWeights && typeof job.scoringWeights === 'object'
        ? this.sanitizeWeights(job.scoringWeights as Partial<ScoreBreakdown>)
        : { ...DEFAULT_SCORE_WEIGHTS };

    const merged: Partial<Record<keyof ScoreBreakdown, unknown>> = { ...base };
    for (const key of SCORE_KEYS) {
      if (dto[key] !== undefined) {
        merged[key] = dto[key];
      }
    }

    const nextWeights = sanitizeExactWeights(merged, base);
    const total = sumScoreWeights(nextWeights);
    if (total !== TOTAL_SCORE_BUDGET) {
      const diff = total - TOTAL_SCORE_BUDGET;
      const hint =
        diff > 0
          ? `đang vượt ${diff} điểm`
          : `đang thiếu ${Math.abs(diff)} điểm`;
      throw new BadRequestException(
        `Tổng đầu điểm của 9 tiêu chí phải bằng đúng ${TOTAL_SCORE_BUDGET} điểm (hiện tại ${total} điểm, ${hint}).`,
      );
    }

    const isIdenticalToDefault = SCORE_KEYS.every(
      (k) => nextWeights[k] === DEFAULT_SCORE_WEIGHTS[k],
    );
    if (isIdenticalToDefault) {
      await this.jobModel.findByIdAndUpdate(jobId, { $unset: { scoringWeights: 1 } }).exec();
    } else {
      await this.jobModel
        .findByIdAndUpdate(jobId, { $set: { scoringWeights: nextWeights } })
        .exec();
    }

    return this.recommendCandidates(jobId, actor, 1, 20);
  }

  async recommendJobsForCandidate(userId: string, page = 1, limit = 10) {
    // Hồ sơ ứng viên và danh sách việc làm độc lập nhau -> tải song song.
    const [bundles, jobs] = await Promise.all([
      this.loadCandidateBundles([new Types.ObjectId(userId)]),
      this.jobModel
        .find({
          status: JobStatus.Approved,
          $or: [
            { deadline: { $exists: false } },
            { deadline: null },
            { deadline: { $gte: new Date() } },
          ],
        })
        .populate('company', 'name logo address industry')
        .populate('category', 'name slug')
        .lean()
        .exec(),
    ]);
    if (bundles.length === 0) {
      throw new NotFoundException('Không tìm thấy hồ sơ ứng viên');
    }
    const candidateBundle = bundles[0];

    const scored = jobs
      .map((job) => ({
        job,
        ...this.scoreCandidateForJob(job, candidateBundle),
      }))
      .sort((a, b) => b.totalScore - a.totalScore);

    const total = scored.length;
    const items = scored.slice((page - 1) * limit, page * limit);
    return { page, limit, total, items };
  }
}
