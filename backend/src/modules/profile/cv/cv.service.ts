import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import * as crypto from 'crypto';
import * as fs from 'fs';
import { Model, Types } from 'mongoose';
import * as puppeteer from 'puppeteer';
import { Role } from '../../../common/enums/role.enum';
import { User, UserDocument } from '../../users/schemas/users.schema';
import { Course, CourseDocument } from '../courses/schemas/courses.schema';
import { Education, EducationDocument } from '../educations/schemas/educations.schema';
import { Health, HealthDocument } from '../health/schemas/health.schema';
import { Language, LanguageDocument } from '../languages/schemas/languages.schema';
import { OtherInfo, OtherInfoDocument } from '../other-info/schemas/other-info.schema';
import { Project, ProjectDocument } from '../projects/schemas/projects.schema';
import {
  WorkExperience,
  WorkExperienceDocument,
} from '../work-experiences/schemas/work-experiences.schema';
import { CandidateCvData, renderCvHtml } from './cv-html.template';
import { CvTemplateType, UpdateCvSettingsDto } from './dto/cv.dto';

@Injectable()
export class CvService {
  private readonly logger = new Logger(CvService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Education.name) private readonly educationModel: Model<EducationDocument>,
    @InjectModel(WorkExperience.name)
    private readonly workExperienceModel: Model<WorkExperienceDocument>,
    @InjectModel(Project.name) private readonly projectModel: Model<ProjectDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Language.name) private readonly languageModel: Model<LanguageDocument>,
    @InjectModel(Health.name) private readonly healthModel: Model<HealthDocument>,
    @InjectModel(OtherInfo.name) private readonly otherInfoModel: Model<OtherInfoDocument>,
    private readonly cfg: ConfigService,
  ) {}

  private calculateCompleteness(data: {
    user: User;
    educationsCount: number;
    workCount: number;
    projectsCount: number;
    extraCount: number;
  }): number {
    const checks = [
      Boolean(data.user.fullName && data.user.phone),
      Boolean(data.user.bio),
      Boolean(data.user.skills && data.user.skills.length > 0),
      Boolean(data.user.desiredTitle),
      data.educationsCount > 0,
      data.workCount > 0 || data.projectsCount > 0,
      data.extraCount > 0,
    ];
    const done = checks.filter(Boolean).length;
    return Math.round((done / checks.length) * 100);
  }

  private buildShareUrl(user: User): string | null {
    if (!user.isCvPublic || !user.cvShareToken) return null;
    const frontendUrl = this.cfg.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    return `${frontendUrl}/cv/shared/${user.cvShareToken}`;
  }

  async getCandidateCv(userId: string): Promise<CandidateCvData> {
    const user = await this.userModel
      .findById(userId)
      .select(
        'email role fullName phone avatar coverImage gender dateOfBirth nationality address website isVerified bio skills desiredTitle desiredLevel desiredSalaryMin desiredLocation cvUrl cvTemplate isCvPublic cvShareToken',
      )
      .lean()
      .exec();

    if (!user) throw new NotFoundException('Không tìm thấy ứng viên');
    if (user.role !== Role.Candidate) {
      throw new BadRequestException('Tài khoản này không phải là ứng viên');
    }

    const userObjectId = new Types.ObjectId(userId);
    const [educations, workExperiences, projects, courses, languages, health, otherInfo] =
      await Promise.all([
        this.educationModel.find({ user: userObjectId }).sort({ startDate: -1 }).lean().exec(),
        this.workExperienceModel.find({ user: userObjectId }).sort({ startDate: -1 }).lean().exec(),
        this.projectModel.find({ user: userObjectId }).sort({ createdAt: -1 }).lean().exec(),
        this.courseModel.find({ user: userObjectId }).sort({ date: -1 }).lean().exec(),
        this.languageModel.find({ user: userObjectId }).sort({ createdAt: -1 }).lean().exec(),
        this.healthModel.find({ user: userObjectId }).sort({ createdAt: -1 }).lean().exec(),
        this.otherInfoModel.find({ user: userObjectId }).sort({ createdAt: -1 }).lean().exec(),
      ]);

    const completeness = this.calculateCompleteness({
      user,
      educationsCount: educations.length,
      workCount: workExperiences.length,
      projectsCount: projects.length,
      extraCount: courses.length + languages.length + otherInfo.length,
    });

    return {
      profile: {
        _id: String(user._id),
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        avatar: user.avatar,
        coverImage: user.coverImage,
        gender: user.gender,
        dateOfBirth: user.dateOfBirth,
        nationality: user.nationality || 'Việt Nam',
        address: user.address,
        website: user.website,
        isVerified: Boolean(user.isVerified),
        bio: user.bio,
        skills: user.skills || [],
        desiredTitle: user.desiredTitle,
        desiredLevel: user.desiredLevel,
        desiredSalaryMin: user.desiredSalaryMin,
        desiredLocation: user.desiredLocation,
        cvUrl: user.cvUrl,
        cvTemplate: (user.cvTemplate as CvTemplateType) || 'modern',
        isCvPublic: Boolean(user.isCvPublic),
        cvShareToken: user.cvShareToken,
      },
      educations,
      workExperiences,
      projects,
      courses,
      languages,
      health,
      otherInfo,
      completeness,
      shareUrl: this.buildShareUrl(user),
    };
  }

  async updateCvSettings(userId: string, dto: UpdateCvSettingsDto) {
    const user = await this.userModel.findById(userId).exec();
    if (!user) throw new NotFoundException('Không tìm thấy ứng viên');

    const updateData: Record<string, unknown> = {};
    if (dto.cvTemplate !== undefined) updateData.cvTemplate = dto.cvTemplate;
    if (dto.isCvPublic !== undefined) updateData.isCvPublic = dto.isCvPublic;
    if (dto.bio !== undefined) updateData.bio = dto.bio;
    if (dto.desiredTitle !== undefined) updateData.desiredTitle = dto.desiredTitle;
    if (dto.desiredLevel !== undefined) updateData.desiredLevel = dto.desiredLevel;
    if (dto.desiredSalaryMin !== undefined) updateData.desiredSalaryMin = dto.desiredSalaryMin;
    if (dto.desiredLocation !== undefined) updateData.desiredLocation = dto.desiredLocation;
    if (dto.skills !== undefined) {
      updateData.skills = Array.from(new Set(dto.skills.map((s) => s.trim()).filter(Boolean)));
    }

    const shouldEnsureToken =
      dto.regenerateShareToken || (dto.isCvPublic === true && !user.cvShareToken);
    if (shouldEnsureToken) {
      updateData.cvShareToken = crypto.randomBytes(16).toString('hex');
    }

    await this.userModel.findByIdAndUpdate(userId, updateData, { new: true }).exec();
    return this.getCandidateCv(userId);
  }

  async getSharedCv(shareToken: string): Promise<CandidateCvData> {
    const user = await this.userModel
      .findOne({ cvShareToken: shareToken, isCvPublic: true })
      .select('_id')
      .lean()
      .exec();

    if (!user) {
      throw new NotFoundException('Liên kết CV không tồn tại hoặc chưa được công khai');
    }

    return this.getCandidateCv(String(user._id));
  }

  private async resolveBrowserExecutable(): Promise<string | undefined> {
    let puppeteerExec: string | undefined;
    try {
      puppeteerExec = await puppeteer.executablePath();
    } catch {
      puppeteerExec = undefined;
    }

    const candidates: Array<string | undefined> = [
      this.cfg.get<string>('PUPPETEER_EXECUTABLE_PATH'),
      puppeteerExec,
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/google-chrome',
    ];

    return candidates.find((p): p is string => Boolean(p && fs.existsSync(p)));
  }

  async renderPdfBuffer(cv: CandidateCvData, template?: CvTemplateType): Promise<Buffer> {
    const html = renderCvHtml(cv, template);
    const executablePath = await this.resolveBrowserExecutable();

    let browser: puppeteer.Browser | null = null;
    try {
      browser = await puppeteer.launch({
        headless: true,
        ...(executablePath ? { executablePath } : {}),
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      const page = await browser.newPage();
      await page.setRequestInterception(true);
      page.on('request', (req) => {
        if (req.url().startsWith('http://') || req.url().startsWith('https://')) {
          return req.abort();
        }
        return req.continue();
      });

      await page.setContent(html, { waitUntil: 'domcontentloaded' });
      const pdfBytes = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: { top: '12mm', bottom: '12mm', left: '12mm', right: '12mm' },
      });
      return Buffer.from(pdfBytes);
    } catch (error) {
      this.logger.error(`Puppeteer PDF generation failed: ${(error as Error).message}`);
      throw new InternalServerErrorException('Không thể xuất file PDF lúc này');
    } finally {
      if (browser) {
        await browser.close().catch(() => undefined);
      }
    }
  }

  async parseCvFile(file?: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Vui lòng chọn file CV (.pdf, .docx, .txt hoặc .md)');
    }
    const lowerName = (file.originalname || '').toLowerCase();
    const allowed = ['.pdf', '.docx', '.txt', '.md'];
    if (!allowed.some((ext) => lowerName.endsWith(ext))) {
      throw new BadRequestException('Chỉ hỗ trợ file .pdf, .docx, .txt hoặc .md');
    }

    const chatbotBase = (
      this.cfg.get<string>('CHATBOT_URL') ||
      process.env.CHATBOT_URL ||
      'http://localhost:8000'
    ).replace(/\/+$/, '');
    const form = new FormData();
    const bytes = new Uint8Array(file.buffer);
    form.append(
      'file',
      new Blob([bytes], { type: file.mimetype || 'application/octet-stream' }),
      file.originalname || 'cv.txt',
    );

    let res: Response;
    try {
      res = await fetch(`${chatbotBase}/parse-cv`, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(30000),
      });
    } catch (error) {
      const err = error as Error;
      this.logger.warn(`CV parser service unreachable: ${err.message}`);
      const isTimeout = err.name === 'TimeoutError' || /timeout|abort/i.test(err.message);
      throw new BadRequestException(
        isTimeout
          ? 'Quá thời gian bóc tách file CV (có thể do PDF nặng hoặc AI phản hồi chậm). Vui lòng thử lại hoặc dùng file .docx / .txt.'
          : 'Dịch vụ bóc tách CV (Flask Chatbot) hiện chưa chạy. Vui lòng khởi động lại npm run dev.',
      );
    }

    const data = (await res.json().catch(() => null)) as {
      error?: string;
      filename?: string;
      parsed?: Record<string, unknown>;
      mode?: string;
    } | null;

    if (!res.ok) {
      this.logger.warn(
        `CV parser returned HTTP ${res.status}: ${data?.error || 'non-JSON response (check if Flask reloaded /parse-cv)'}`,
      );
      throw new BadRequestException(data?.error || 'Không thể bóc tách nội dung từ file CV này');
    }
    return data;
  }

  private parseOptionalDate(val: unknown): Date | undefined {
    if (typeof val !== 'string' || !val.trim()) return undefined;
    const d = new Date(val.trim());
    return Number.isNaN(d.getTime()) ? undefined : d;
  }

  async applyParsedCv(
    userId: string,
    parsed: Record<string, unknown>,
    replaceExisting = false,
  ): Promise<CandidateCvData> {
    const user = await this.userModel.findById(userId).exec();
    if (!user) throw new NotFoundException('Không tìm thấy ứng viên');
    if (user.role !== Role.Candidate) {
      throw new BadRequestException('Tài khoản này không phải là ứng viên');
    }

    const userObjectId = new Types.ObjectId(userId);
    const str = (v: unknown, max = 500) =>
      typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;

    const userUpdates: Record<string, unknown> = {};
    const fullName = str(parsed.fullName, 120);
    const phone = str(parsed.phone, 30);
    const address = str(parsed.address, 200);
    const website = str(parsed.website, 250);
    const bio = str(parsed.bio, 1000);
    const desiredTitle = str(parsed.desiredTitle, 140);
    const desiredLocation = str(parsed.desiredLocation, 120);
    const desiredLevel =
      typeof parsed.desiredLevel === 'string' &&
      ['intern', 'junior', 'middle', 'senior'].includes(parsed.desiredLevel)
        ? parsed.desiredLevel
        : undefined;
    const desiredSalaryMin =
      typeof parsed.desiredSalaryMin === 'number' &&
      Number.isFinite(parsed.desiredSalaryMin) &&
      parsed.desiredSalaryMin > 0
        ? Math.round(parsed.desiredSalaryMin)
        : undefined;

    if (fullName && (replaceExisting || !user.fullName)) userUpdates.fullName = fullName;
    if (phone && (replaceExisting || !user.phone)) userUpdates.phone = phone;
    if (address && (replaceExisting || !user.address)) userUpdates.address = address;
    if (website && (replaceExisting || !user.website)) userUpdates.website = website;
    if (bio && (replaceExisting || !user.bio)) userUpdates.bio = bio;
    if (desiredTitle && (replaceExisting || !user.desiredTitle)) userUpdates.desiredTitle = desiredTitle;
    if (desiredLocation && (replaceExisting || !user.desiredLocation)) {
      userUpdates.desiredLocation = desiredLocation;
    }
    if (desiredLevel && (replaceExisting || !user.desiredLevel)) userUpdates.desiredLevel = desiredLevel;
    if (desiredSalaryMin && (replaceExisting || !user.desiredSalaryMin)) {
      userUpdates.desiredSalaryMin = desiredSalaryMin;
    }

    if (Array.isArray(parsed.skills)) {
      const incoming = parsed.skills
        .map((s) => (typeof s === 'string' ? s.trim() : ''))
        .filter(Boolean);
      if (incoming.length > 0) {
        const base = replaceExisting ? [] : user.skills || [];
        const seen = new Set(base.map((s) => s.toLowerCase()));
        const merged = [...base];
        for (const sk of incoming) {
          if (!seen.has(sk.toLowerCase())) {
            seen.add(sk.toLowerCase());
            merged.push(sk);
          }
        }
        userUpdates.skills = merged;
      }
    }

    if (Object.keys(userUpdates).length > 0) {
      await this.userModel.findByIdAndUpdate(userId, { $set: userUpdates }).exec();
    }

    const workExps = Array.isArray(parsed.workExperiences)
      ? (parsed.workExperiences as Array<Record<string, unknown>>)
      : [];
    if (workExps.length > 0) {
      if (replaceExisting) {
        await this.workExperienceModel.deleteMany({ user: userObjectId }).exec();
      }
      const existing = replaceExisting
        ? []
        : await this.workExperienceModel.find({ user: userObjectId }).select('company position').lean().exec();
      const existingKeys = new Set(
        existing.map((e) => `${(e.company || '').toLowerCase()}|${(e.position || '').toLowerCase()}`),
      );
      const toInsert = [];
      for (const w of workExps.slice(0, 15)) {
        const company = str(w.company, 150) || 'Công ty';
        const position = str(w.position, 150) || 'Nhân viên';
        const key = `${company.toLowerCase()}|${position.toLowerCase()}`;
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          toInsert.push({
            user: userObjectId,
            company,
            position,
            startDate: this.parseOptionalDate(w.startDate),
            endDate: this.parseOptionalDate(w.endDate),
            description: str(w.description, 1500) || '',
          });
        }
      }
      if (toInsert.length > 0) {
        await this.workExperienceModel.insertMany(toInsert);
      }
    }

    const educations = Array.isArray(parsed.educations)
      ? (parsed.educations as Array<Record<string, unknown>>)
      : [];
    if (educations.length > 0) {
      if (replaceExisting) {
        await this.educationModel.deleteMany({ user: userObjectId }).exec();
      }
      const existing = replaceExisting
        ? []
        : await this.educationModel.find({ user: userObjectId }).select('school major').lean().exec();
      const existingKeys = new Set(
        existing.map((e) => `${(e.school || '').toLowerCase()}|${(e.major || '').toLowerCase()}`),
      );
      const toInsert = [];
      for (const e of educations.slice(0, 10)) {
        const school = str(e.school, 180) || '';
        const major = str(e.major, 150) || '';
        if (!school && !major) continue;
        const key = `${school.toLowerCase()}|${major.toLowerCase()}`;
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          toInsert.push({
            user: userObjectId,
            school,
            major,
            degree: str(e.degree, 120) || 'Đại học',
            startDate: this.parseOptionalDate(e.startDate),
            endDate: this.parseOptionalDate(e.endDate),
          });
        }
      }
      if (toInsert.length > 0) {
        await this.educationModel.insertMany(toInsert);
      }
    }

    const projects = Array.isArray(parsed.projects)
      ? (parsed.projects as Array<Record<string, unknown>>)
      : [];
    if (projects.length > 0) {
      if (replaceExisting) {
        await this.projectModel.deleteMany({ user: userObjectId }).exec();
      }
      const existing = replaceExisting
        ? []
        : await this.projectModel.find({ user: userObjectId }).select('name').lean().exec();
      const existingKeys = new Set(existing.map((p) => (p.name || '').toLowerCase()));
      const toInsert = [];
      for (const p of projects.slice(0, 10)) {
        const name = str(p.name, 160);
        if (!name) continue;
        const key = name.toLowerCase();
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          toInsert.push({
            user: userObjectId,
            name,
            description: str(p.description, 1200) || '',
            technologies: Array.isArray(p.technologies)
              ? p.technologies.map((t) => (typeof t === 'string' ? t.trim() : '')).filter(Boolean)
              : [],
            url: str(p.url, 300) || '',
          });
        }
      }
      if (toInsert.length > 0) {
        await this.projectModel.insertMany(toInsert);
      }
    }

    const languages = Array.isArray(parsed.languages)
      ? (parsed.languages as Array<Record<string, unknown>>)
      : [];
    if (languages.length > 0) {
      if (replaceExisting) {
        await this.languageModel.deleteMany({ user: userObjectId }).exec();
      }
      const existing = replaceExisting
        ? []
        : await this.languageModel.find({ user: userObjectId }).select('name').lean().exec();
      const existingKeys = new Set(existing.map((l) => (l.name || '').toLowerCase()));
      const toInsert = [];
      for (const l of languages.slice(0, 10)) {
        const name = str(l.name, 80);
        if (!name) continue;
        const key = name.toLowerCase();
        if (!existingKeys.has(key)) {
          existingKeys.add(key);
          toInsert.push({
            user: userObjectId,
            name,
            level: str(l.level, 80) || 'Trung cấp',
          });
        }
      }
      if (toInsert.length > 0) {
        await this.languageModel.insertMany(toInsert);
      }
    }

    return this.getCandidateCv(userId);
  }
}
