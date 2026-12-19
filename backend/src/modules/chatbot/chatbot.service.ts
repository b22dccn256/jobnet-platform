import { HttpService } from '@nestjs/axios';
import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { firstValueFrom } from 'rxjs';
import { SearchService } from '../search/search.service';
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

  async chat(message: string, history: ChatHistoryItemDto[] = [], userId?: string, lang?: 'VI' | 'EN') {
    const baseUrl = this.cfg.get<string>('CHATBOT_URL') || 'http://localhost:8000';
    const url = `${baseUrl.replace(/\/+$/, '')}/chat`;

    try {
      const res = await firstValueFrom(
        this.http.post(url, { message, history, lang }, { timeout: 20000 }),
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
