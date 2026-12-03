import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { escapeRegex, slugify } from '../../common/utils/string.util';
import { CreateCategoryDto, QueryCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { Category, CategoryDocument } from './schemas/categories.schema';

const CATEGORY_LIST_TTL_MS = 5 * 60_000;

type CategoryListResult = {
  items: unknown[];
  total: number;
  page: number;
  limit: number;
};

@Injectable()
export class CategoryService {
  /** Danh mục ngành rất ít thay đổi nhưng được gọi ở hầu hết các trang: cache 5 phút, xóa khi CUD. */
  private readonly listCache = new Map<
    string,
    { expiresAt: number; value: Promise<CategoryListResult> }
  >();

  constructor(@InjectModel(Category.name) private readonly model: Model<CategoryDocument>) {}

  private invalidateListCache() {
    this.listCache.clear();
  }

  async create(dto: CreateCategoryDto) {
    const name = dto.name.trim();
    const slug = slugify(dto.slug || name);
    if (!slug) {
      throw new BadRequestException('Slug danh mục không hợp lệ');
    }

    const duplicate = await this.model.findOne({ $or: [{ name }, { slug }] }).exec();
    if (duplicate) {
      throw new ConflictException('Tên hoặc slug danh mục đã tồn tại');
    }

    const created = await this.model.create({
      name,
      slug,
      description: dto.description?.trim(),
    });
    this.invalidateListCache();
    return created;
  }

  findAll(query: QueryCategoryDto): Promise<CategoryListResult> {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const q = query.q?.trim() || '';
    const cacheKey = `${page}|${limit}|${q}`;
    const now = Date.now();
    const cached = this.listCache.get(cacheKey);
    if (cached && cached.expiresAt > now) return cached.value;

    const filter: Record<string, unknown> = {};
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ name: regex }, { slug: regex }];
    }

    const value = Promise.all([
      this.model
        .find(filter)
        .sort({ name: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.model.countDocuments(filter),
    ])
      .then(([items, total]) => ({ items, total, page, limit }))
      .catch((err) => {
        this.listCache.delete(cacheKey);
        throw err;
      });
    this.listCache.set(cacheKey, { expiresAt: now + CATEGORY_LIST_TTL_MS, value });
    return value;
  }

  async findOne(id: string) {
    const doc = await this.model.findById(id).exec();
    if (!doc) throw new NotFoundException('Không tìm thấy danh mục');
    return doc;
  }

  async update(id: string, dto: UpdateCategoryDto) {
    const existing = await this.findOne(id);
    const name = dto.name ? dto.name.trim() : existing.name;
    const slug = dto.slug ? slugify(dto.slug) : dto.name ? slugify(name) : existing.slug;
    if (!slug) {
      throw new BadRequestException('Slug danh mục không hợp lệ');
    }

    const duplicate = await this.model
      .findOne({
        _id: { $ne: id },
        $or: [{ name }, { slug }],
      })
      .exec();
    if (duplicate) {
      throw new ConflictException('Tên hoặc slug danh mục đã tồn tại');
    }

    const updated = await this.model
      .findByIdAndUpdate(
        id,
        {
          name,
          slug,
          ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
        },
        { new: true },
      )
      .exec();
    this.invalidateListCache();
    return updated;
  }

  async remove(id: string) {
    const doc = await this.model.findByIdAndDelete(id).exec();
    if (!doc) throw new NotFoundException('Không tìm thấy danh mục');
    this.invalidateListCache();
    return { deleted: true };
  }
}
