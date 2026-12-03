import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Role } from '../../common/enums/role.enum';
import { AuthUserPayload } from '../../common/interfaces/auth-user.interface';
import { escapeRegex } from '../../common/utils/string.util';
import { CreateCompanyDto, QueryCompanyDto, UpdateCompanyDto } from './dto/company.dto';
import { Company, CompanyDocument } from './schemas/companies.schema';

const COMPANY_BY_USER_TTL_MS = 60_000;

@Injectable()
export class CompanyService {
  /**
   * Cache ngắn hạn userId -> company. Hầu hết API của nhà tuyển dụng phải tra cứu công ty trước
   * khi truy vấn tiếp, mỗi lần tốn thêm 1 round-trip tới Atlas. Cache tự xóa khi tạo/sửa/xóa công ty.
   */
  private readonly companyByUserCache = new Map<
    string,
    { expiresAt: number; value: Promise<CompanyDocument | null> }
  >();

  constructor(@InjectModel(Company.name) private readonly model: Model<CompanyDocument>) {}

  private invalidateCompanyCache(userId?: unknown) {
    if (userId) this.companyByUserCache.delete(String(userId));
    else this.companyByUserCache.clear();
  }

  async createForUser(userId: string, dto: CreateCompanyDto) {
    const existing = await this.model.findOne({ user: new Types.ObjectId(userId) }).exec();
    if (existing) {
      throw new ConflictException('Tài khoản nhà tuyển dụng đã có hồ sơ công ty');
    }

    const created = await this.model.create({
      ...dto,
      name: dto.name.trim(),
      user: new Types.ObjectId(userId),
    });
    this.invalidateCompanyCache(userId);
    return created;
  }

  findOptionalByUser(userId: string): Promise<CompanyDocument | null> {
    const now = Date.now();
    const cached = this.companyByUserCache.get(userId);
    if (cached && cached.expiresAt > now) return cached.value;

    const value = this.model
      .findOne({ user: new Types.ObjectId(userId) })
      .exec()
      .catch((err) => {
        this.companyByUserCache.delete(userId);
        throw err;
      });
    this.companyByUserCache.set(userId, { expiresAt: now + COMPANY_BY_USER_TTL_MS, value });
    return value;
  }

  async findByUser(userId: string) {
    // Màn hình hồ sơ công ty luôn đọc trực tiếp DB để hiển thị dữ liệu mới nhất.
    const doc = await this.model.findOne({ user: new Types.ObjectId(userId) }).exec();
    if (!doc) throw new NotFoundException('Bạn chưa tạo hồ sơ công ty');
    return doc;
  }

  async findAll(query: QueryCompanyDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const filter: Record<string, unknown> = {};

    if (query.q?.trim()) {
      const regex = new RegExp(escapeRegex(query.q.trim()), 'i');
      filter.$or = [{ name: regex }, { industry: regex }, { address: regex }];
    }
    if (query.industry?.trim()) {
      filter.industry = new RegExp(escapeRegex(query.industry.trim()), 'i');
    }
    if (query.size?.trim()) {
      filter.size = new RegExp(escapeRegex(query.size.trim()), 'i');
    }

    const [items, total] = await Promise.all([
      this.model.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).exec(),
      this.model.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }

  async findOne(id: string) {
    const doc = await this.model
      .findById(id)
      .populate('user', 'fullName email')
      .exec();
    if (!doc) throw new NotFoundException('Không tìm thấy công ty');
    return doc;
  }

  private assertOwnerOrAdmin(company: CompanyDocument, actor: AuthUserPayload) {
    if (actor.role === Role.Admin) return;
    if (String(company.user) !== actor.userId) {
      throw new ForbiddenException('Bạn không có quyền thao tác trên công ty này');
    }
  }

  async updateWithOwnership(id: string, actor: AuthUserPayload, dto: UpdateCompanyDto) {
    const company = await this.model.findById(id).exec();
    if (!company) throw new NotFoundException('Không tìm thấy công ty');
    this.assertOwnerOrAdmin(company, actor);

    const cleanData = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );
    const updated = await this.model.findByIdAndUpdate(id, cleanData, { new: true }).exec();
    this.invalidateCompanyCache(company.user);
    return updated;
  }

  async removeWithOwnership(id: string, actor: AuthUserPayload) {
    const company = await this.model.findById(id).exec();
    if (!company) throw new NotFoundException('Không tìm thấy công ty');
    this.assertOwnerOrAdmin(company, actor);

    await this.model.findByIdAndDelete(id).exec();
    this.invalidateCompanyCache(company.user);
    return { deleted: true };
  }
}
