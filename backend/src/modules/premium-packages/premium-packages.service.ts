import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { CreatePremiumPackageDto, UpdatePremiumPackageDto } from './dto/premium-package.dto';
import { PremiumPackage, PremiumPackageDocument } from './schemas/premium-packages.schema';

@Injectable()
export class PremiumPackageService implements OnModuleInit {
  private readonly logger = new Logger(PremiumPackageService.name);

  constructor(
    @InjectModel(PremiumPackage.name) private readonly model: Model<PremiumPackageDocument>,
  ) {}

  async onModuleInit() {
    try {
      const packages = await this.model.find().lean().exec();
      for (const pkg of packages) {
        const isNamedPro = /\bpro\b/i.test(pkg.name || '');
        const isHighTier =
          isNamedPro || ((pkg.price ?? 0) >= 1_000_000 && (pkg.postLimit ?? 0) >= 50);
        const features = Array.isArray(pkg.features) ? [...pkg.features] : [];
        const hasSuggestionFeatureText = features.some((f) => /gợi\s*ý\s*ứng\s*viên/i.test(f));

        const updates: Record<string, unknown> = {};

        // Chỉ backfill tài liệu cũ chưa từng có cờ; không ghi đè lựa chọn Admin đã chỉnh sửa.
        if (isHighTier && pkg.allowCustomWeights === undefined) {
          // Backfill legacy Pro package documents created before allowCustomWeights existed
          updates.allowCustomWeights = true;
          updates.allowCandidateSuggestion = true;
          if (!features.some((f) => /9\s*tiêu\s*chí/i.test(f))) {
            updates.features = [
              ...features,
              'Tùy chỉnh đầu điểm 9 tiêu chí chấm điểm ứng viên',
            ];
          }
        } else if (pkg.allowCustomWeights === true && pkg.allowCandidateSuggestion !== true) {
          updates.allowCandidateSuggestion = true;
        } else if (pkg.allowCandidateSuggestion === undefined) {
          updates.allowCandidateSuggestion = Boolean(
            hasSuggestionFeatureText || (pkg.price ?? 0) >= 500_000 || (pkg.postLimit ?? 0) >= 10,
          );
          if (pkg.allowCustomWeights === undefined) {
            updates.allowCustomWeights = false;
          }
        }

        if (Object.keys(updates).length > 0) {
          await this.model.updateOne({ _id: pkg._id }, { $set: updates }).exec();
        }
      }
    } catch (error) {
      this.logger.warn(
        `Could not backfill premium package capabilities: ${(error as Error).message}`,
      );
    }
  }

  create(dto: CreatePremiumPackageDto) {
    const features = dto.features?.map((f) => f.trim()).filter(Boolean) || [];
    const allowCustomWeights = Boolean(dto.allowCustomWeights);
    const allowCandidateSuggestion =
      allowCustomWeights ||
      (dto.allowCandidateSuggestion !== undefined
        ? dto.allowCandidateSuggestion
        : features.some((f) => /gợi\s*ý\s*ứng\s*viên/i.test(f)) ||
          dto.price >= 500_000 ||
          (dto.postLimit ?? 0) >= 10);

    return this.model.create({
      ...dto,
      name: dto.name.trim(),
      features,
      allowCustomWeights,
      allowCandidateSuggestion,
    });
  }

  async findAll(page = 1, limit = 10) {
    const [items, total] = await Promise.all([
      this.model.find().sort({ price: 1 }).skip((page - 1) * limit).limit(limit).exec(),
      this.model.countDocuments(),
    ]);
    return { items, total, page, limit };
  }

  async findOne(id: string) {
    const doc = await this.model.findById(id).exec();
    if (!doc) throw new NotFoundException('Không tìm thấy gói dịch vụ');
    return doc;
  }

  async update(id: string, dto: UpdatePremiumPackageDto) {
    const cleanData = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    ) as Partial<PremiumPackage>;
    if (cleanData.name) cleanData.name = cleanData.name.trim();
    if (cleanData.features) {
      cleanData.features = cleanData.features.map((f) => f.trim()).filter(Boolean);
    }
    if (cleanData.allowCustomWeights === true) {
      cleanData.allowCandidateSuggestion = true;
    }

    const doc = await this.model.findByIdAndUpdate(id, cleanData, { new: true }).exec();
    if (!doc) throw new NotFoundException('Không tìm thấy gói dịch vụ');
    return doc;
  }

  async remove(id: string) {
    const doc = await this.model.findByIdAndDelete(id).exec();
    if (!doc) throw new NotFoundException('Không tìm thấy gói dịch vụ');
    return { deleted: true };
  }
}
