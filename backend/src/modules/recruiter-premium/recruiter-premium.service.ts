import { ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Model, Types } from 'mongoose';
import { Role } from '../../common/enums/role.enum';
import { AuthUserPayload } from '../../common/interfaces/auth-user.interface';
import { CompanyService } from '../companies/companies.service';
import { Job, JobDocument } from '../jobs/schemas/jobs.schema';
import { QueryRecruiterPremiumDto } from './dto/recruiter-premium.dto';
import { RecruiterPremium, RecruiterPremiumDocument } from './schemas/recruiter-premium.schema';

export const FREE_STARTER_POST_LIMIT = 2;

const PACKAGE_POPULATE_FIELDS =
  'name price durationDays postLimit features allowCandidateSuggestion allowCustomWeights';

interface PopulatedPackageLike {
  _id?: unknown;
  name?: string;
  price?: number;
  durationDays?: number;
  postLimit?: number;
  features?: string[];
  allowCandidateSuggestion?: boolean;
  allowCustomWeights?: boolean;
}

export function isProCustomWeightsPackage(pkg?: unknown): boolean {
  if (!pkg || typeof pkg !== 'object') return false;
  const p = pkg as PopulatedPackageLike;
  // Cờ do Admin đặt tường minh luôn được ưu tiên; heuristic chỉ dùng cho dữ liệu cũ chưa có cờ.
  if (p.allowCustomWeights === true) return true;
  if (p.allowCustomWeights === false) {
    return false;
  }
  if (
    Array.isArray(p.features) &&
    p.features.some((f) => /9\s*tiêu\s*chí|tùy\s*chỉnh\s*đầu\s*điểm/i.test(f))
  ) {
    return true;
  }
  return Boolean(
    (p.price ?? 0) >= 1_000_000 ||
      (p.postLimit ?? 0) >= 50 ||
      /\bpro\b/i.test(p.name || ''),
  );
}

export function isCandidateSuggestionPackage(pkg?: unknown): boolean {
  if (!pkg || typeof pkg !== 'object') {
    return true;
  }
  if (isProCustomWeightsPackage(pkg)) return true;
  const p = pkg as PopulatedPackageLike;
  if (typeof p.allowCandidateSuggestion === 'boolean') {
    return p.allowCandidateSuggestion;
  }
  if (Array.isArray(p.features) && p.features.length > 0) {
    if (p.features.some((f) => /gợi\s*ý\s*ứng\s*viên/i.test(f))) return true;
    if ((p.price ?? 0) > 0 && (p.price ?? 0) < 500_000) return false;
  }
  return Boolean((p.price ?? 0) >= 500_000 || (p.postLimit ?? 0) >= 10 || p.price === undefined);
}

export function getPackageTierRank(pkg?: unknown): number {
  if (!pkg || typeof pkg !== 'object') return 0;
  if (isProCustomWeightsPackage(pkg)) return 3;
  if (isCandidateSuggestionPackage(pkg)) return 2;
  return 1;
}

export interface CompanyEntitlementsSummary {
  active: boolean;
  subscription: RecruiterPremiumDocument | null;
  activePackagesCount: number;
  canSuggestCandidates: boolean;
  canCustomizeWeights: boolean;
  totalRemainingPosts: number;
  hasEverPurchased: boolean;
  postedJobsCount: number;
  freeQuotaTotal: number;
  freeRemainingPosts: number;
  effectiveRemainingPosts: number;
  latestEndAt: Date | null;
}

@Injectable()
export class RecruiterPremiumService {
  private readonly logger = new Logger(RecruiterPremiumService.name);

  constructor(
    @InjectModel(RecruiterPremium.name)
    private readonly model: Model<RecruiterPremiumDocument>,
    private readonly companyService: CompanyService,
    @Optional()
    @InjectModel(Job.name)
    private readonly jobModel?: Model<JobDocument>,
  ) {}

  createPendingOrder(
    companyId: Types.ObjectId | string,
    packageId: string,
    paymentRef: string,
    amount?: number,
  ) {
    return this.model.create({
      company: new Types.ObjectId(String(companyId)),
      package: new Types.ObjectId(packageId),
      paymentRef,
      paymentStatus: 'pending',
      ...(typeof amount === 'number' ? { amount } : {}),
    });
  }

  findByPaymentRef(paymentRef: string) {
    return this.model
      .findOne({ paymentRef })
      .populate('package', PACKAGE_POPULATE_FIELDS)
      .exec();
  }

  activateOrder(orderId: Types.ObjectId | string, durationDays: number, postLimit: number) {
    const startAt = new Date();
    const endAt = new Date(startAt.getTime() + durationDays * 24 * 60 * 60 * 1000);
    return this.model
      .findByIdAndUpdate(
        orderId,
        {
          paymentStatus: 'success',
          startAt,
          endAt,
          remainingPosts: postLimit,
        },
        { new: true },
      )
      .populate('package', PACKAGE_POPULATE_FIELDS)
      .exec();
  }

  markFailed(orderId: Types.ObjectId | string) {
    return this.model
      .findByIdAndUpdate(orderId, { paymentStatus: 'failed' }, { new: true })
      .exec();
  }

  private sortOrdersByHighestTier(orders: RecruiterPremiumDocument[]): RecruiterPremiumDocument[] {
    return [...orders].sort((a, b) => {
      const rankDiff = getPackageTierRank(b.package) - getPackageTierRank(a.package);
      if (rankDiff !== 0) return rankDiff;
      const priceA = (a.package as unknown as PopulatedPackageLike)?.price ?? 0;
      const priceB = (b.package as unknown as PopulatedPackageLike)?.price ?? 0;
      if (priceB !== priceA) return priceB - priceA;
      const endA = a.endAt ? new Date(a.endAt).getTime() : 0;
      const endB = b.endAt ? new Date(b.endAt).getTime() : 0;
      return endB - endA;
    });
  }

  /**
   * Tự động quét các gói đã hết hạn (endAt <= now) nhưng vẫn còn remainingPosts > 0
   * để trừ sạch số tin còn dư của ĐÚNG gói hết hạn đó (không ảnh hưởng các gói còn hạn khác).
   */
  async expireOverdueOrders(companyId?: Types.ObjectId | string) {
    const now = new Date();
    const filter: Record<string, unknown> = {
      paymentStatus: 'success',
      endAt: { $lte: now },
      remainingPosts: { $gt: 0 },
    };
    if (companyId) {
      filter.company = new Types.ObjectId(String(companyId));
    }

    const overdueOrders = await this.model.find(filter).exec();
    let expiredOrdersCount = 0;
    let revokedPostsTotal = 0;

    for (const order of overdueOrders) {
      const endTime = order.endAt ? new Date(order.endAt).getTime() : Infinity;
      const unused = Math.max(0, order.remainingPosts ?? 0);
      // Bảo vệ kép: chỉ thu hồi đúng gói đã quá hạn và còn dư tin
      if (endTime > now.getTime() || unused <= 0) {
        continue;
      }

      if (typeof this.model.updateOne === 'function') {
        const res = await this.model
          .updateOne(
            {
              _id: order._id,
              paymentStatus: 'success',
              endAt: { $lte: now },
              remainingPosts: { $gt: 0 },
            },
            {
              $set: {
                remainingPosts: 0,
                expiredUnusedPosts: (order.expiredUnusedPosts ?? 0) + unused,
                expiredAt: now,
              },
            },
          )
          .exec();
        if ((res as { modifiedCount?: number })?.modifiedCount) {
          expiredOrdersCount += 1;
          revokedPostsTotal += unused;
        }
      }
    }

    if (expiredOrdersCount > 0) {
      this.logger.log(
        `Expired ${expiredOrdersCount} overdue package(s), revoked ${revokedPostsTotal} unused post quota(s).`,
      );
    }

    return { expiredOrdersCount, revokedPostsTotal };
  }

  /** Cron tự động chạy mỗi giờ để thu hồi số tin còn dư của các gói đã hết hạn. */
  @Cron(CronExpression.EVERY_HOUR)
  async handleScheduledExpiration() {
    try {
      await this.expireOverdueOrders();
    } catch (error) {
      this.logger.warn(`Scheduled package expiration check failed: ${(error as Error).message}`);
    }
  }

  async findActiveOrdersByCompany(companyId: Types.ObjectId | string) {
    const orders = await this.model
      .find({
        company: new Types.ObjectId(String(companyId)),
        paymentStatus: 'success',
        endAt: { $gt: new Date() },
      })
      .populate('package', PACKAGE_POPULATE_FIELDS)
      .exec();
    return this.sortOrdersByHighestTier(orders);
  }

  async findActiveByCompany(companyId: Types.ObjectId | string) {
    const sorted = await this.findActiveOrdersByCompany(companyId);
    return sorted[0] || null;
  }

  async getCompanyEntitlements(
    companyId: Types.ObjectId | string,
    existingJobsCountOverride?: number,
  ): Promise<CompanyEntitlementsSummary> {
    const companyObjId = new Types.ObjectId(String(companyId));
    await this.expireOverdueOrders(companyObjId);
    const [activeOrders, paidOrdersCount, postedJobsCount] = await Promise.all([
      this.findActiveOrdersByCompany(companyObjId),
      this.model.countDocuments({ company: companyObjId, paymentStatus: 'success' }),
      existingJobsCountOverride !== undefined
        ? Promise.resolve(existingJobsCountOverride)
        : this.jobModel
          ? this.jobModel.countDocuments({ company: companyObjId })
          : Promise.resolve(0),
    ]);

    const subscription = activeOrders[0] || null;
    const active = activeOrders.length > 0;
    const canSuggestCandidates = activeOrders.some((o) =>
      o.package ? isCandidateSuggestionPackage(o.package) : true,
    );
    const canCustomizeWeights = activeOrders.some((o) => isProCustomWeightsPackage(o.package));
    const totalRemainingPosts = activeOrders.reduce(
      (sum, o) => sum + Math.max(0, o.remainingPosts ?? 0),
      0,
    );
    const latestEndAt = activeOrders.reduce<Date | null>((latest, o) => {
      if (!o.endAt) return latest;
      const dt = new Date(o.endAt);
      return !latest || dt.getTime() > latest.getTime() ? dt : latest;
    }, null);

    const hasEverPurchased = paidOrdersCount > 0;
    const freeRemainingPosts = hasEverPurchased
      ? 0
      : Math.max(0, FREE_STARTER_POST_LIMIT - postedJobsCount);
    const effectiveRemainingPosts = hasEverPurchased ? totalRemainingPosts : freeRemainingPosts;

    return {
      active,
      subscription,
      activePackagesCount: activeOrders.length,
      canSuggestCandidates,
      canCustomizeWeights,
      totalRemainingPosts,
      hasEverPurchased,
      postedJobsCount,
      freeQuotaTotal: FREE_STARTER_POST_LIMIT,
      freeRemainingPosts,
      effectiveRemainingPosts,
      latestEndAt,
    };
  }

  async consumePostQuota(companyId: Types.ObjectId | string, existingJobsCountOverride?: number) {
    const companyObjId = new Types.ObjectId(String(companyId));
    await this.expireOverdueOrders(companyObjId);
    const now = new Date();

    // 1. Ưu tiên trừ lượt đăng từ gói trả phí còn hạn có hạn sử dụng gần nhất (FIFO theo endAt)
    const consumedOrder = await this.model
      .findOneAndUpdate(
        {
          company: companyObjId,
          paymentStatus: 'success',
          endAt: { $gt: now },
          remainingPosts: { $gt: 0 },
        },
        { $inc: { remainingPosts: -1 } },
        { sort: { endAt: 1, createdAt: 1 }, new: true },
      )
      .exec();

    if (consumedOrder) {
      return {
        source: 'package' as const,
        orderId: consumedOrder._id,
        remainingPosts: consumedOrder.remainingPosts,
      };
    }

    // 2. Nếu không còn lượt trả phí khả dụng, kiểm tra lịch sử mua gói của doanh nghiệp
    const [paidOrdersCount, unexpiredZeroQuotaCount] = await Promise.all([
      this.model.countDocuments({ company: companyObjId, paymentStatus: 'success' }),
      this.model.countDocuments({
        company: companyObjId,
        paymentStatus: 'success',
        endAt: { $gt: now },
      }),
    ]);

    if (paidOrdersCount > 0) {
      if (unexpiredZeroQuotaCount > 0) {
        throw new ForbiddenException(
          'Doanh nghiệp đã sử dụng hết số lượt đăng tin của gói hiện tại. Vui lòng mua thêm hoặc nâng cấp gói dịch vụ để đăng tin mới.',
        );
      }
      throw new ForbiddenException(
        'Gói dịch vụ đăng tin của doanh nghiệp đã hết hạn. Vui lòng gia hạn hoặc mua gói mới để tiếp tục đăng tin tuyển dụng.',
      );
    }

    // 3. Doanh nghiệp mới chưa từng mua gói được cấp hạn mức dùng thử khởi tạo (2 tin miễn phí)
    const jobsCount =
      existingJobsCountOverride !== undefined
        ? existingJobsCountOverride
        : this.jobModel
          ? await this.jobModel.countDocuments({ company: companyObjId })
          : 0;

    if (jobsCount >= FREE_STARTER_POST_LIMIT) {
      throw new ForbiddenException(
        `Doanh nghiệp đã sử dụng hết ${FREE_STARTER_POST_LIMIT} lượt đăng tin miễn phí khởi tạo. Vui lòng nâng cấp gói dịch vụ để tiếp tục đăng tin tuyển dụng.`,
      );
    }

    return {
      source: 'free' as const,
      orderId: null,
      remainingPosts: Math.max(0, FREE_STARTER_POST_LIMIT - jobsCount - 1),
    };
  }

  async refundPostQuota(orderId?: Types.ObjectId | string | null) {
    if (!orderId) return;
    const now = new Date();
    if (typeof this.model.updateOne === 'function') {
      // Chỉ hoàn lượt nếu gói đó vẫn còn hạn sử dụng
      await this.model
        .updateOne(
          { _id: orderId, paymentStatus: 'success', endAt: { $gt: now } },
          { $inc: { remainingPosts: 1 } },
        )
        .exec();
      return;
    }
    await this.model.findByIdAndUpdate(orderId, { $inc: { remainingPosts: 1 } }).exec();
  }

  async getActiveForUser(userId: string): Promise<CompanyEntitlementsSummary> {
    const company = await this.companyService.findOptionalByUser(userId);
    if (!company) {
      return {
        active: false,
        subscription: null,
        activePackagesCount: 0,
        canSuggestCandidates: false,
        canCustomizeWeights: false,
        totalRemainingPosts: 0,
        hasEverPurchased: false,
        postedJobsCount: 0,
        freeQuotaTotal: FREE_STARTER_POST_LIMIT,
        freeRemainingPosts: FREE_STARTER_POST_LIMIT,
        effectiveRemainingPosts: FREE_STARTER_POST_LIMIT,
        latestEndAt: null,
      };
    }
    return this.getCompanyEntitlements(company._id);
  }

  async findMyOrders(userId: string, query: QueryRecruiterPremiumDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const company = await this.companyService.findOptionalByUser(userId);
    if (!company) {
      return { items: [], total: 0, page, limit };
    }

    await this.expireOverdueOrders(company._id);

    const filter: Record<string, unknown> = { company: company._id };
    if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .populate('package', PACKAGE_POPULATE_FIELDS)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.model.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }

  async findAll(query: QueryRecruiterPremiumDto) {
    await this.expireOverdueOrders();
    const page = query.page || 1;
    const limit = query.limit || 10;
    const filter: Record<string, unknown> = {};
    if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;

    const [items, total] = await Promise.all([
      this.model
        .find(filter)
        .populate('company', 'name logo')
        .populate('package', PACKAGE_POPULATE_FIELDS)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.model.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }

  async findOneAuthorized(id: string, actor: AuthUserPayload) {
    const doc = await this.model
      .findById(id)
      .populate('company', 'name user')
      .populate('package', PACKAGE_POPULATE_FIELDS)
      .exec();
    if (!doc) throw new NotFoundException('Không tìm thấy đơn gói dịch vụ');

    if (actor.role === Role.Admin) return doc;

    const ownerId = (doc.company as unknown as { user?: Types.ObjectId })?.user;
    if (!ownerId || String(ownerId) !== actor.userId) {
      throw new ForbiddenException('Bạn không có quyền xem đơn dịch vụ này');
    }
    return doc;
  }
}
