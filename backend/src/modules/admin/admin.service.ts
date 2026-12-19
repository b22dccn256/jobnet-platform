import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JobStatus } from '../../common/enums/job-status.enum';
import { Role } from '../../common/enums/role.enum';
import { escapeRegex } from '../../common/utils/string.util';
import { Application, ApplicationDocument } from '../applications/schemas/applications.schema';
import { Company, CompanyDocument } from '../companies/schemas/companies.schema';
import { Job, JobDocument } from '../jobs/schemas/jobs.schema';
import {
  RecruiterPremium,
  RecruiterPremiumDocument,
} from '../recruiter-premium/schemas/recruiter-premium.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { SearchService } from '../search/search.service';
import { User, UserDocument } from '../users/schemas/users.schema';
import {
  AdminJobsQueryDto,
  AdminUsersQueryDto,
  ModerateJobDto,
  UpdateUserRoleDto,
  UpdateUserStatusDto,
} from './dto/admin.dto';

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);

  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(Job.name) private readonly jobModel: Model<JobDocument>,
    @InjectModel(Company.name) private readonly companyModel: Model<CompanyDocument>,
    @InjectModel(Application.name) private readonly applicationModel: Model<ApplicationDocument>,
    @InjectModel(RecruiterPremium.name)
    private readonly premiumOrderModel: Model<RecruiterPremiumDocument>,
    private readonly searchService: SearchService,
    @Optional() private readonly notificationsService?: NotificationsService,
  ) {}

  async listUsers(query: AdminUsersQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const filter: Record<string, unknown> = {};

    if (query.role) filter.role = query.role;
    if (query.isActive !== undefined) filter.isActive = query.isActive;
    if (query.q?.trim()) {
      const regex = new RegExp(escapeRegex(query.q.trim()), 'i');
      filter.$or = [{ email: regex }, { fullName: regex }];
    }

    const [items, total] = await Promise.all([
      this.userModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.userModel.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }

  async updateUserStatus(id: string, actorId: string, dto: UpdateUserStatusDto) {
    if (id === actorId && !dto.isActive) {
      throw new BadRequestException('Không thể tự khóa tài khoản của chính mình');
    }
    const doc = await this.userModel
      .findByIdAndUpdate(id, { isActive: dto.isActive }, { new: true })
      .exec();
    if (!doc) throw new NotFoundException('Không tìm thấy người dùng');
    return doc;
  }

  async updateUserRole(id: string, actorId: string, dto: UpdateUserRoleDto) {
    if (id === actorId && dto.role !== Role.Admin) {
      throw new BadRequestException('Không thể tự hạ quyền quản trị của chính mình');
    }
    const doc = await this.userModel
      .findByIdAndUpdate(id, { role: dto.role }, { new: true })
      .exec();
    if (!doc) throw new NotFoundException('Không tìm thấy người dùng');
    return doc;
  }

  async deleteUser(id: string, actorId: string) {
    if (id === actorId) {
      throw new BadRequestException('Không thể tự xóa tài khoản của chính mình');
    }
    const user = await this.userModel.findById(id).exec();
    if (!user) {
      throw new NotFoundException('Không tìm thấy người dùng');
    }

    // Dọn dữ liệu doanh nghiệp, tin tuyển dụng & chỉ mục Elasticsearch nếu là Nhà tuyển dụng
    const companies = await this.companyModel.find({ user: user._id }).exec();
    const companyIds = companies.map((c) => c._id);

    if (companyIds.length > 0) {
      const companyJobs = await this.jobModel.find({ company: { $in: companyIds } }).exec();
      const jobIds = companyJobs.map((j) => j._id);

      for (const job of companyJobs) {
        try {
          await this.searchService.removeJob(String(job._id));
        } catch (error) {
          this.logger.warn(
            `Search index cleanup skipped for job ${job._id}: ${(error as Error).message}`,
          );
        }
      }

      if (jobIds.length > 0) {
        await this.applicationModel.deleteMany({ job: { $in: jobIds } }).exec();
        await this.jobModel.deleteMany({ _id: { $in: jobIds } }).exec();
      }
      await this.premiumOrderModel.deleteMany({ company: { $in: companyIds } }).exec();
      await this.companyModel.deleteMany({ _id: { $in: companyIds } }).exec();
    }

    // Dọn đơn ứng tuyển của người dùng này
    await this.applicationModel.deleteMany({ user: user._id }).exec();

    // Dọn các collection phụ thuộc (hồ sơ CV, lưu tin, theo dõi, thông báo, lịch sử chat)
    const db = this.userModel.db;
    if (db) {
      const userOwnedCollections = [
        'educations',
        'work_experiences',
        'projects',
        'courses',
        'languages',
        'health',
        'other_info',
        'job_likes',
        'company_follows',
        'notifications',
        'chat_messages',
      ];
      await Promise.all(
        userOwnedCollections.map((col) =>
          db
            .collection(col)
            .deleteMany({ user: user._id })
            .catch(() => undefined),
        ),
      );
      if (companyIds.length > 0) {
        await db
          .collection('company_follows')
          .deleteMany({ company: { $in: companyIds } })
          .catch(() => undefined);
      }
    }

    await this.userModel.findByIdAndDelete(id).exec();
    return { deleted: true, id };
  }

  async listJobs(query: AdminJobsQueryDto) {
    const page = query.page || 1;
    const limit = query.limit || 10;
    const filter: Record<string, unknown> = {};

    if (query.status) filter.status = query.status;
    if (query.q?.trim()) {
      const regex = new RegExp(escapeRegex(query.q.trim()), 'i');
      filter.$or = [{ title: regex }, { location: regex }, { skills: regex }];
    }

    const [items, total] = await Promise.all([
      this.jobModel
        .find(filter)
        .populate('company', 'name logo address')
        .populate('category', 'name slug')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.jobModel.countDocuments(filter),
    ]);
    return { items, total, page, limit };
  }

  async moderateJob(id: string, dto: ModerateJobDto) {
    if (!dto.approve && !dto.reason?.trim()) {
      throw new BadRequestException('Vui lòng nhập lý do từ chối tin tuyển dụng');
    }

    const nextStatus = dto.approve ? JobStatus.Approved : JobStatus.Rejected;
    const updated = await this.jobModel
      .findByIdAndUpdate(
        id,
        {
          status: nextStatus,
          rejectReason: dto.approve ? '' : dto.reason?.trim(),
        },
        { new: true },
      )
      .populate('company', 'name logo address user')
      .populate('category', 'name slug')
      .exec();

    if (!updated) throw new NotFoundException('Không tìm thấy tin tuyển dụng');

    const employerUserId = (updated.company as unknown as { user?: unknown })?.user;
    if (employerUserId && this.notificationsService) {
      await this.notificationsService.createInApp({
        userId: String(employerUserId),
        type: 'job_moderated',
        title: dto.approve ? 'Tin tuyển dụng đã được duyệt' : 'Tin tuyển dụng bị từ chối',
        titleEn: dto.approve ? 'Job posting approved' : 'Job posting rejected',
        message: dto.approve
          ? `Tin "${updated.title}" đã hiển thị công khai trên JobNet.`
          : `Tin "${updated.title}" cần chỉnh sửa: ${dto.reason?.trim() || ''}`,
        messageEn: dto.approve
          ? `Your job "${updated.title}" is now live on JobNet.`
          : `Your job "${updated.title}" was rejected: ${dto.reason?.trim() || ''}`,
        link: '/employer/jobs',
      });
    }

    try {
      if (dto.approve) {
        await this.searchService.indexJob(updated);
      } else {
        await this.searchService.removeJob(id);
      }
    } catch (error) {
      this.logger.warn(
        `Search index sync skipped for job ${id}: ${(error as Error).message}`,
      );
    }

    return updated;
  }

  async report() {
    const [
      totalUsers,
      activeUsers,
      candidates,
      employers,
      admins,
      totalCompanies,
      totalJobs,
      pendingJobs,
      approvedJobs,
      rejectedJobs,
      closedJobs,
      totalApplications,
      revenueStats,
    ] = await Promise.all([
      this.userModel.countDocuments(),
      this.userModel.countDocuments({ isActive: true }),
      this.userModel.countDocuments({ role: Role.Candidate }),
      this.userModel.countDocuments({ role: Role.Employer }),
      this.userModel.countDocuments({ role: Role.Admin }),
      this.companyModel.countDocuments(),
      this.jobModel.countDocuments(),
      this.jobModel.countDocuments({ status: JobStatus.Pending }),
      this.jobModel.countDocuments({ status: JobStatus.Approved }),
      this.jobModel.countDocuments({ status: JobStatus.Rejected }),
      this.jobModel.countDocuments({ status: JobStatus.Closed }),
      this.applicationModel.countDocuments(),
      this.premiumOrderModel.aggregate([
        { $match: { paymentStatus: 'success' } },
        {
          $lookup: {
            from: 'premium_packages',
            localField: 'package',
            foreignField: '_id',
            as: 'packageInfo',
          },
        },
        { $unwind: { path: '$packageInfo', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: null,
            totalRevenue: {
              $sum: { $ifNull: ['$amount', { $ifNull: ['$packageInfo.price', 0] }] },
            },
            ordersCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const revenueSummary = revenueStats[0] || { totalRevenue: 0, ordersCount: 0 };

    return {
      revenue: revenueSummary.totalRevenue,
      premiumOrders: revenueSummary.ordersCount,
      users: {
        total: totalUsers,
        active: activeUsers,
        candidates,
        employers,
        admins,
      },
      companies: totalCompanies,
      jobs: {
        total: totalJobs,
        pending: pendingJobs,
        approved: approvedJobs,
        rejected: rejectedJobs,
        closed: closedJobs,
      },
      applications: totalApplications,
    };
  }
}
