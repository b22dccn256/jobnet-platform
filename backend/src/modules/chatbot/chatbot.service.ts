import { HttpService } from '@nestjs/axios';
import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { firstValueFrom } from 'rxjs';
import { SearchService } from '../search/search.service';
import { CvService } from '../profile/cv/cv.service';
import { RecommendationService } from '../recommendation/recommendation.service';
import { ChatHistoryItemDto } from './dto/chatbot.dto';
import { ChatMessage, ChatMessageDocument } from './schemas/chat-message.schema';

@Injectable()
export class ChatbotService {
  private readonly logger = new Logger(ChatbotService.name);

  constructor(
    private readonly http: HttpService,
    private readonly cfg: ConfigService,
    private readonly searchService: SearchService,
    @Optional()
    @InjectModel(ChatMessage.name)
    private readonly chatMessageModel?: Model<ChatMessageDocument>,
    @Optional() private readonly cvService?: CvService,
    @Optional() private readonly recommendationService?: RecommendationService,
  ) {}

  async getHistory(userId: string, limit = 50) {
    if (!this.chatMessageModel) return { items: [] };
    const items = await this.chatMessageModel
      .find({ user: new Types.ObjectId(userId) })
      .sort({ createdAt: 1 })
      .limit(Math.max(1, Math.min(100, limit)))
      .lean()
      .exec();
    return { items };
  }

  async clearHistory(userId: string) {
    if (!this.chatMessageModel) return { cleared: true };
    await this.chatMessageModel.deleteMany({ user: new Types.ObjectId(userId) }).exec();
    return { cleared: true };
  }

  private async persistTurn(
    userId: string | undefined,
    userMessage: string,
    assistantReply: string,
    jobs: unknown[],
  ) {
    if (!userId || !this.chatMessageModel) return;
    try {
      const uid = new Types.ObjectId(userId);
      await this.chatMessageModel.insertMany([
        { user: uid, role: 'user', content: userMessage },
        { user: uid, role: 'assistant', content: assistantReply, jobs: jobs.slice(0, 5) },
      ]);
    } catch (error) {
      this.logger.warn(`Failed to persist chat turn: ${(error as Error).message}`);
    }
  }

  private async buildUserContext(userId?: string): Promise<string> {
    if (!userId || !this.cvService) return '';
    try {
      const [cv, recRes] = await Promise.all([
        this.cvService.getCandidateCv(userId).catch(() => null),
        this.recommendationService
          ? this.recommendationService.recommendJobsForCandidate(userId, 1, 5).catch(() => null)
          : Promise.resolve(null),
      ]);
      if (!cv?.profile) return '';

      const p = cv.profile;
      const lines: string[] = [
        `Họ tên: ${p.fullName || p.email} | Hoàn thiện CV: ${cv.completeness}% | Đã xác thực email: ${p.isVerified ? 'Có' : 'Chưa'}`,
        `Định hướng: Vị trí="${p.desiredTitle || 'Chưa đặt'}", Cấp bậc="${p.desiredLevel || 'Chưa đặt'}", Khu vực="${p.desiredLocation || 'Chưa đặt'}", Lương kỳ vọng tối thiểu=${p.desiredSalaryMin ? `${Math.round(p.desiredSalaryMin / 1_000_000)}M VND` : 'Thỏa thuận'}`,
        `Kỹ năng hiện có (${(p.skills || []).length}): ${(p.skills || []).join(', ') || 'Chưa cập nhật'}`,
      ];

      if (cv.workExperiences?.length) {
        const expTxt = cv.workExperiences
          .slice(0, 3)
          .map((w) => `${w.position || ''} tại ${w.company || ''}`)
          .join('; ');
        lines.push(`Kinh nghiệm (${cv.workExperiences.length} mục): ${expTxt}`);
      } else {
        lines.push('Kinh nghiệm làm việc: Chưa cập nhật mục nào');
      }

      if (cv.projects?.length) {
        const projTxt = cv.projects
          .slice(0, 3)
          .map((pr) => `${pr.name || ''} [${(pr.technologies || []).join(', ')}]`)
          .join('; ');
        lines.push(`Dự án (${cv.projects.length} mục): ${projTxt}`);
      } else {
        lines.push('Dự án cá nhân: Chưa cập nhật');
      }

      if (cv.educations?.length) {
        const eduTxt = cv.educations
          .slice(0, 2)
          .map((e) => `${e.degree || ''} ${e.major || ''} - ${e.school || ''}`.trim())
          .join('; ');
        lines.push(`Học vấn: ${eduTxt}`);
      }

      if (recRes?.items?.length) {
        const scoredLines = recRes.items.slice(0, 4).map((it, idx) => {
          const j = it.job as { title?: string; location?: string; skills?: string[]; company?: { name?: string } };
          const b = it.breakdown;
          return `${idx + 1}. "${j.title}" (${j.company?.name || 'DN'}, ${j.location || ''}) -> Đạt ${it.totalScore}/${it.maxScore}đ (${it.percent}%, hạng ${it.rank}) [kỹ năng ${b.skills}đ, kinh nghiệm ${b.experience}đ, dự án ${b.projects}đ, cấp bậc ${b.level}đ, lương ${b.salary}đ, địa điểm ${b.location}đ, học vấn ${b.education}đ, chất lượng CV ${b.profileQuality}đ] | Kỹ năng tin yêu cầu: ${(j.skills || []).join(', ')}`;
        });
        lines.push(`Top việc làm hệ thống chấm 105đ cho ứng viên này:\n${scoredLines.join('\n')}`);
      }

      return lines.join('\n');
    } catch {
      return '';
    }
  }

  async chat(message: string, history: ChatHistoryItemDto[] = [], userId?: string, lang?: 'VI' | 'EN') {
    const baseUrl = this.cfg.get<string>('CHATBOT_URL') || 'http://localhost:8000';
    const url = `${baseUrl.replace(/\/+$/, '')}/chat`;
    const userContext = await this.buildUserContext(userId);

    try {
      const res = await firstValueFrom(
        this.http.post(url, { message, history, lang, userContext }, { timeout: 18000 }),
      );
      await this.persistTurn(userId, message, res.data?.reply || '', res.data?.jobs || []);
      return {
        mode: 'flask-llm',
        ...res.data,
      };
    } catch (error) {
      this.logger.warn(
        `Flask chatbot unreachable (${(error as Error).message}). Using search fallback.`,
      );
      const searchRes = await this.searchService.searchJobs(message, {
        q: message,
        page: 1,
        limit: 5,
      });
      const items = searchRes.items || [];
      const reply =
        items.length > 0
          ? `Hiện dịch vụ AI đang tạm bận, tôi tìm nhanh được ${items.length} việc làm liên quan đến "${message}" cho bạn.`
          : `Hiện dịch vụ AI đang tạm bận và chưa tìm thấy việc làm khớp trực tiếp với "${message}". Bạn hãy thử từ khóa ngắn gọn hơn như kỹ năng hoặc địa điểm.`;

      await this.persistTurn(userId, message, reply, items);
      return {
        mode: 'backend-fallback',
        reply,
        filters: { keyword: message },
        jobs: items,
      };
    }
  }
}
