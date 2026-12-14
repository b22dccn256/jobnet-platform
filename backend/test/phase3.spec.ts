import * as assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, it } from 'node:test';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Types } from 'mongoose';
import { Role } from '../src/common/enums/role.enum';
import { JobService } from '../src/modules/jobs/jobs.service';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { PaymentService } from '../src/modules/payments/payments.service';
import { RecommendationService } from '../src/modules/recommendation/recommendation.service';
import { RecruiterPremiumService } from '../src/modules/recruiter-premium/recruiter-premium.service';
import { SearchService } from '../src/modules/search/search.service';
import { StorageService } from '../src/modules/storage/storage.service';

function makeQuery<T>(value: T) {
  const chain = {
    select: () => chain,
    sort: () => chain,
    skip: () => chain,
    limit: () => chain,
    populate: () => chain,
    lean: () => chain,
    exec: async () => value,
  };
  return chain;
}

describe('Phase 3 Storage & Search', () => {
  it('StorageService validates file type/size, blocks traversal, and uploads via local fallback', async () => {
    const cfg = {
      get: (k: string) =>
        ({
          MINIO_BUCKET: 'jobnet',
          MINIO_ENDPOINT: '127.0.0.1',
          MINIO_PORT: '9000',
          PORT: '4000',
        })[k],
    };
    const service = new StorageService(cfg as never);

    await assert.rejects(() => service.upload(undefined, 'cv'), BadRequestException);
    await assert.rejects(
      () =>
        service.upload(
          {
            originalname: 'malware.exe',
            mimetype: 'application/x-msdownload',
            size: 100,
            buffer: Buffer.from('x'),
          } as Express.Multer.File,
          'cv',
        ),
      BadRequestException,
    );
    await assert.rejects(
      () =>
        service.upload(
          {
            originalname: 'big.pdf',
            mimetype: 'application/pdf',
            size: 6 * 1024 * 1024,
            buffer: Buffer.from('x'),
          } as Express.Multer.File,
          'cv',
        ),
      BadRequestException,
    );
    await assert.rejects(() => service.getUrl('../../etc/passwd'), BadRequestException);

    const res = await service.upload(
      {
        originalname: 'My CV 2026.pdf',
        mimetype: 'application/pdf',
        size: 1024,
        buffer: Buffer.from('%PDF-1.4 test'),
      } as Express.Multer.File,
      'cv',
    );
    assert.equal(res.storage, 'local');
    assert.ok(res.key.startsWith('cv/'));
    assert.ok(res.key.endsWith('.pdf'));

    const loaded = await service.getFileBuffer(res.key);
    assert.equal(loaded.buffer.toString(), '%PDF-1.4 test');

    const localPath = path.resolve(process.cwd(), 'uploads', res.key);
    if (fs.existsSync(localPath)) {
      fs.unlinkSync(localPath);
    }
  });

  it('SearchService falls back cleanly to MongoDB when Elasticsearch is offline', async () => {
    const fakeJobs = [{ _id: 'j1', title: 'NestJS Backend Developer', skills: ['NestJS'] }];
    const cursor = {
      sort: () => cursor,
      skip: () => cursor,
      limit: () => cursor,
      project: () => cursor,
      toArray: async () => fakeJobs,
    };
    const connection = {
      collection: () => ({
        find: () => cursor,
        countDocuments: async () => 1,
      }),
    };
    const cfg = { get: () => 'http://127.0.0.1:19200' };
    const service = new SearchService(cfg as never, connection as never);

    (service as unknown as { client: unknown }).client = {
      indices: {
        exists: async () => {
          throw new Error('ECONNREFUSED');
        },
      },
      search: async () => {
        throw new Error('ECONNREFUSED');
      },
    };

    const result = await service.searchJobs('NestJS', { page: 1, limit: 10 });
    assert.equal(result.engine, 'mongodb-fallback');
    assert.equal(result.total, 1);
    assert.equal(result.items.length, 1);

    const suggest = await service.suggest('Nest');
    assert.equal(suggest.engine, 'mongodb-fallback');
    assert.ok(suggest.suggestions.includes('NestJS'));
  });
});

describe('Phase 3 VNPay Payments', () => {
  it('supports dev mock payment URL creation and idempotent order activation', async () => {
    const orderState = {
      _id: 'ord1',
      company: 'comp1',
      package: 'pkg1',
      paymentRef: '',
      paymentStatus: 'pending',
    };
    const pkgDoc = { _id: 'pkg1', name: 'SME Pro', price: 699000, durationDays: 30, postLimit: 15 };

    const cfg = { get: () => '' };
    const companyService = { findOptionalByUser: async () => ({ _id: 'comp1' }) };
    const packageService = { findOne: async () => pkgDoc };
    const recruiterPremiumService = {
      createPendingOrder: async (_cid: string, _pid: string, ref: string) => {
        orderState.paymentRef = ref;
        return orderState;
      },
      findByPaymentRef: async (ref: string) => (ref === orderState.paymentRef ? orderState : null),
      activateOrder: async () => {
        orderState.paymentStatus = 'success';
        return orderState;
      },
      markFailed: async () => {
        orderState.paymentStatus = 'failed';
        return orderState;
      },
    };

    const service = new PaymentService(
      cfg as never,
      companyService as never,
      packageService as never,
      recruiterPremiumService as never,
    );

    const created = await service.createVnpayUrl('user1', 'pkg1', '127.0.0.1');
    assert.equal(created.mode, 'mock');
    assert.ok(created.paymentUrl.includes('vnp_SecureHash=MOCK_VALID'));

    const returned = await service.handleVnpayReturn({
      vnp_TxnRef: created.paymentRef,
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
      vnp_SecureHash: 'MOCK_VALID',
    });
    assert.equal(returned.success, true);
    assert.equal(orderState.paymentStatus, 'success');

    const repeated = await service.handleVnpayReturn({
      vnp_TxnRef: created.paymentRef,
      vnp_ResponseCode: '00',
      vnp_SecureHash: 'MOCK_VALID',
    });
    assert.equal(repeated.alreadyProcessed, true);
  });

  it('verifies HMAC-SHA512 signatures strictly when VNPAY_HASH_SECRET is configured', async () => {
    const secret = 'TEST_VNPAY_SECRET_KEY';
    const orderState = { _id: 'ord2', package: 'pkg1', paymentRef: 'TXN123', paymentStatus: 'pending' };
    const cfg = {
      get: (k: string) =>
        ({
          VNPAY_TMN_CODE: 'TMN01',
          VNPAY_HASH_SECRET: secret,
        })[k],
    };
    const recruiterPremiumService = {
      findByPaymentRef: async () => orderState,
      markFailed: async () => ({ ...orderState, paymentStatus: 'failed' }),
    };

    const packageService = {
      findOne: async () => ({ _id: 'pkg1', price: 699000, durationDays: 30, postLimit: 15 }),
    };
    const service = new PaymentService(
      cfg as never,
      {} as never,
      packageService as never,
      recruiterPremiumService as never,
    );

    const params = {
      vnp_TxnRef: 'TXN123',
      vnp_Amount: '69900000',
      vnp_ResponseCode: '24',
    };
    const { secureHash } = service.signParams(params, secret);

    await assert.rejects(
      () => service.handleVnpayReturn({ ...params, vnp_SecureHash: 'tampered_hash' }),
      BadRequestException,
    );

    const wrongAmountParams = { ...params, vnp_Amount: '100000' };
    const wrongSigned = service.signParams(wrongAmountParams, secret);
    await assert.rejects(
      () =>
        service.handleVnpayReturn({
          ...wrongAmountParams,
          vnp_SecureHash: wrongSigned.secureHash,
        }),
      BadRequestException,
    );

    const cancelled = await service.handleVnpayReturn({ ...params, vnp_SecureHash: secureHash });
    assert.equal(cancelled.success, false);
    assert.equal(cancelled.order?.paymentStatus, 'failed');
  });
});

describe('Phase 3 Recommendation & Notifications', () => {
  it('scores candidate suitability out of 105 and enforces Premium access for employers', async () => {
    const employerId = new Types.ObjectId().toString();
    const jobDoc = {
      _id: 'job1',
      title: 'Backend NestJS Developer',
      requirements: 'TypeScript, NestJS, MongoDB',
      skills: ['TypeScript', 'NestJS', 'MongoDB'],
      location: 'Hà Nội',
      workMode: 'hybrid',
      level: 'junior',
      education: 'Đại học',
      salaryMin: 15000000,
      salaryMax: 25000000,
      company: { _id: new Types.ObjectId(), user: employerId, name: 'SME Corp' },
    };

    let activeSub: Record<string, unknown> | null = null;
    const jobModel = {
      findById: () => makeQuery(jobDoc),
      findByIdAndUpdate: (_id: string, update: { $set?: { scoringWeights?: Record<string, number> }; $unset?: { scoringWeights?: number } }) => {
        if (update.$unset?.scoringWeights) {
          delete (jobDoc as Record<string, unknown>).scoringWeights;
        } else if (update.$set?.scoringWeights) {
          (jobDoc as Record<string, unknown>).scoringWeights = update.$set.scoringWeights;
        }
        return makeQuery(jobDoc);
      },
    };
    const emptyModel = { find: () => makeQuery([]) };
    const recruiterPremiumService = { findActiveByCompany: async () => activeSub };

    const service = new RecommendationService(
      jobModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      emptyModel as never,
      recruiterPremiumService as never,
    );

    const strongScore = service.scoreCandidateForJob(jobDoc, {
      user: {
        _id: 'c1',
        email: 'strong@test.local',
        fullName: 'Strong Candidate',
        phone: '0912345678',
        bio: 'NestJS backend dev',
        skills: ['TypeScript', 'NestJS', 'MongoDB'],
        desiredTitle: 'Backend NestJS Developer',
        desiredLevel: 'junior',
        desiredSalaryMin: 18000000,
        desiredLocation: 'Hà Nội',
      },
      educations: [{ school: 'PTIT', major: 'CNTT', degree: 'Kỹ sư Đại học' }],
      workExperiences: [
        {
          position: 'Backend NestJS Developer',
          company: 'Tech A',
          startDate: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000),
          description: 'NestJS API with MongoDB',
        },
      ],
      projects: [{ name: 'JobNet', technologies: ['NestJS', 'MongoDB'] }],
      coursesCount: 1,
      languagesCount: 1,
    });

    const weakScore = service.scoreCandidateForJob(jobDoc, {
      user: {
        _id: 'c2',
        email: 'weak@test.local',
        skills: ['Photoshop'],
        desiredTitle: 'Graphic Designer',
        desiredLevel: 'intern',
        desiredSalaryMin: 50000000,
        desiredLocation: 'Cần Thơ',
      },
      educations: [],
      workExperiences: [],
      projects: [],
      coursesCount: 0,
      languagesCount: 0,
    });

    assert.ok(strongScore.totalScore <= 105);
    assert.ok(strongScore.percent >= 85);
    assert.equal(strongScore.rank, 'EXCELLENT');
    assert.ok(weakScore.percent < 45);
    assert.equal(weakScore.rank, 'WEAK');

    await assert.rejects(
      () =>
        service.recommendCandidates('job1', {
          userId: employerId,
          email: 'emp@test.local',
          role: Role.Employer,
        }),
      ForbiddenException,
    );

    activeSub = { _id: 'sub1', remainingPosts: 5, package: { price: 699000, postLimit: 15, allowCustomWeights: false } };
    const result = await service.recommendCandidates('job1', {
      userId: employerId,
      email: 'emp@test.local',
      role: Role.Employer,
    });
    assert.equal(result.total, 0);
    assert.equal(result.canCustomizeWeights, false);
    assert.equal(result.maxScore, 105);

    // Non-Pro package cannot customize 9-criteria weights
    await assert.rejects(
      () =>
        service.updateJobWeights(
          'job1',
          { userId: employerId, email: 'emp@test.local', role: Role.Employer },
          { skills: 50, experience: 30 },
        ),
      ForbiddenException,
    );

    // Pro package unlocks custom weights with strict 105-point save validation (no auto-rebalancing)
    activeSub = { _id: 'sub2', remainingPosts: 50, package: { price: 1499000, postLimit: 50, allowCustomWeights: true } };

    // Saving weights that do NOT sum to 105 (e.g. changing skills=50 alone -> sum=120, or sum=95) MUST be rejected with BadRequestException
    await assert.rejects(
      () =>
        service.updateJobWeights(
          'job1',
          { userId: employerId, email: 'emp@test.local', role: Role.Employer },
          { skills: 50 },
        ),
      BadRequestException,
    );
    await assert.rejects(
      () =>
        service.updateJobWeights(
          'job1',
          { userId: employerId, email: 'emp@test.local', role: Role.Employer },
          { skills: 25, experience: 25, level: 10, projects: 10, title: 5, salary: 5, location: 5, education: 5, profileQuality: 5 },
        ),
      BadRequestException,
    );

    // Exact 105-point custom configuration saves cleanly without altering any chosen criterion
    const updatedRes = await service.updateJobWeights(
      'job1',
      { userId: employerId, email: 'emp@test.local', role: Role.Employer },
      { skills: 48, experience: 20, projects: 20, level: 6, title: 2, salary: 4, location: 3, education: 0, profileQuality: 2 },
    );
    assert.equal(updatedRes.canCustomizeWeights, true);
    assert.equal(updatedRes.isCustomApplied, true);
    assert.equal(updatedRes.maxScore, 105);
    assert.equal(updatedRes.weights.skills, 48);
    assert.equal(updatedRes.weights.projects, 20);
    assert.equal(updatedRes.weights.education, 0);

    const customStrong = service.scoreCandidateForJob(jobDoc, {
      user: {
        _id: 'c1',
        email: 'strong@test.local',
        skills: ['TypeScript', 'NestJS', 'MongoDB'],
        desiredLevel: 'junior',
      },
      educations: [],
      workExperiences: [
        {
          position: 'Backend NestJS Developer',
          startDate: new Date(Date.now() - 400 * 24 * 60 * 60 * 1000),
          description: 'NestJS API',
        },
      ],
      projects: [{ name: 'JobNet', technologies: ['NestJS', 'MongoDB'] }],
      coursesCount: 0,
      languagesCount: 0,
    }, updatedRes.weights);
    assert.equal(customStrong.maxScore, 105);
    assert.equal(customStrong.breakdown.skills, 48);

    const resetRes = await service.updateJobWeights(
      'job1',
      { userId: employerId, email: 'emp@test.local', role: Role.Employer },
      { reset: true },
    );
    assert.equal(resetRes.isCustomApplied, false);
    assert.equal(resetRes.maxScore, 105);

    // Legacy Pro package without allowCustomWeights field (pre-migration DB document) still unlocks custom weights
    activeSub = {
      _id: 'subLegacyPro',
      remainingPosts: 50,
      package: { name: 'Gói Doanh Nghiệp Pro', price: 1499000, postLimit: 50 },
    };
    const legacyProRes = await service.recommendCandidates('job1', {
      userId: employerId,
      email: 'emp@test.local',
      role: Role.Employer,
    });
    assert.equal(legacyProRes.canCustomizeWeights, true);

    // Basic SME package (299k, 5 posts, no suggestion feature) only grants job posts, not AI candidate suggestions
    activeSub = {
      _id: 'subBasic',
      remainingPosts: 5,
      package: {
        name: 'Gói Cơ Bản SME',
        price: 299000,
        postLimit: 5,
        features: ['Đăng tối đa 5 tin/tháng', 'Hiển thị nhãn Xác thực SME'],
      },
    };
    await assert.rejects(
      () =>
        service.recommendCandidates('job1', {
          userId: employerId,
          email: 'emp@test.local',
          role: Role.Employer,
        }),
      ForbiddenException,
    );
  });

  it('RecruiterPremiumService + JobService enforce multi-order Pro union, FIFO post consumption, and time-based entitlements', async () => {
    const employerId = new Types.ObjectId().toString();
    const companyId = new Types.ObjectId();
    const now = Date.now();

    interface FakeOrder {
      _id: string;
      company: Types.ObjectId;
      paymentStatus: string;
      endAt: Date;
      remainingPosts: number;
      package: {
        _id: string;
        name: string;
        price: number;
        durationDays: number;
        postLimit: number;
        features?: string[];
        allowCandidateSuggestion?: boolean;
        allowCustomWeights?: boolean;
      };
    }

    let orders: FakeOrder[] = [];
    let companyJobCount = 0;

    const premiumModel = {
      find: () =>
        makeQuery(
          orders.filter(
            (o) => o.paymentStatus === 'success' && o.endAt.getTime() > Date.now(),
          ),
        ),
      countDocuments: async (filter: { endAt?: unknown }) => {
        if (filter.endAt) {
          return orders.filter(
            (o) => o.paymentStatus === 'success' && o.endAt.getTime() > Date.now(),
          ).length;
        }
        return orders.filter((o) => o.paymentStatus === 'success').length;
      },
      findOneAndUpdate: () => {
        const candidates = orders
          .filter(
            (o) =>
              o.paymentStatus === 'success' &&
              o.endAt.getTime() > Date.now() &&
              o.remainingPosts > 0,
          )
          .sort((a, b) => a.endAt.getTime() - b.endAt.getTime());
        const target = candidates[0] || null;
        if (target) {
          target.remainingPosts -= 1;
        }
        return makeQuery(target);
      },
      findByIdAndUpdate: (id: string) => {
        const target = orders.find((o) => o._id === id) || null;
        if (target) target.remainingPosts += 1;
        return makeQuery(target);
      },
    };
    const companyService = {
      findOptionalByUser: async () => ({ _id: companyId, user: employerId }),
    };
    const jobModel = {
      countDocuments: async () => companyJobCount,
      create: async (data: Record<string, unknown>) => {
        companyJobCount += 1;
        return { _id: `job-${companyJobCount}`, ...data };
      },
    };

    const premiumService = new RecruiterPremiumService(
      premiumModel as never,
      companyService as never,
      jobModel as never,
    );
    const jobService = new JobService(
      jobModel as never,
      companyService as never,
      { findOne: async () => ({}) } as never,
      { removeJob: async () => undefined } as never,
      premiumService,
    );

    // 1. Free starter company gets 2 free posts, blocked on 3rd
    let ent = await premiumService.getCompanyEntitlements(companyId);
    assert.equal(ent.active, false);
    assert.equal(ent.effectiveRemainingPosts, 2);

    await jobService.createForEmployer(employerId, { title: 'Free Job 1' });
    await jobService.createForEmployer(employerId, { title: 'Free Job 2' });
    await assert.rejects(
      () => jobService.createForEmployer(employerId, { title: 'Free Job 3' }),
      ForbiddenException,
    );

    // 2. Multi-order: company has Growth (expires LATER, 1 post left) + Pro (expires EARLIER, 1 post left)
    orders = [
      {
        _id: 'ord-growth',
        company: companyId,
        paymentStatus: 'success',
        endAt: new Date(now + 45 * 86400000),
        remainingPosts: 1,
        package: {
          _id: 'pkg-growth',
          name: 'Gói Tăng Tốc Tuyển Dụng',
          price: 699000,
          durationDays: 30,
          postLimit: 15,
          allowCandidateSuggestion: true,
          allowCustomWeights: false,
        },
      },
      {
        _id: 'ord-pro',
        company: companyId,
        paymentStatus: 'success',
        endAt: new Date(now + 20 * 86400000),
        remainingPosts: 1,
        package: {
          _id: 'pkg-pro',
          name: 'Gói Doanh Nghiệp Pro',
          price: 1499000,
          durationDays: 90,
          postLimit: 50,
          allowCandidateSuggestion: true,
          allowCustomWeights: true,
        },
      },
    ];

    ent = await premiumService.getCompanyEntitlements(companyId);
    assert.equal(ent.active, true);
    assert.equal(ent.canCustomizeWeights, true);
    assert.equal((ent.subscription?.package as { name?: string })?.name, 'Gói Doanh Nghiệp Pro');
    assert.equal(ent.totalRemainingPosts, 2);

    // 3. Posting 2 jobs consumes FIFO (earliest endAt first: ord-pro -> ord-growth)
    await jobService.createForEmployer(employerId, { title: 'Paid Job 1' });
    assert.equal(orders.find((o) => o._id === 'ord-pro')?.remainingPosts, 0);
    assert.equal(orders.find((o) => o._id === 'ord-growth')?.remainingPosts, 1);

    await jobService.createForEmployer(employerId, { title: 'Paid Job 2' });
    assert.equal(orders.find((o) => o._id === 'ord-growth')?.remainingPosts, 0);

    // 4. With remainingPosts = 0 across all orders, 3rd paid post is blocked, BUT time-based Pro entitlements stay active!
    await assert.rejects(
      () => jobService.createForEmployer(employerId, { title: 'Paid Job 3 (Over Limit)' }),
      ForbiddenException,
    );
    ent = await premiumService.getCompanyEntitlements(companyId);
    assert.equal(ent.active, true);
    assert.equal(ent.canCustomizeWeights, true);
    assert.equal(ent.effectiveRemainingPosts, 0);
  });

  it('NotificationsService sends digest emails to matched candidates safely', async () => {
    const c1 = new Types.ObjectId();
    const company1 = new Types.ObjectId();
    const sentEmails: Array<{ to: string; subject: string; html: string }> = [];

    const userModel = {
      find: () =>
        makeQuery([
          {
            _id: c1,
            email: 'ha@test.local',
            fullName: 'Hà',
            skills: ['NestJS', 'TypeScript'],
            desiredLocation: 'Hà Nội',
          },
        ]),
    };
    const jobModel = {
      find: () =>
        makeQuery([
          {
            _id: new Types.ObjectId(),
            title: 'Backend <script>alert(1)</script> NestJS',
            skills: ['NestJS'],
            location: 'Hà Nội',
            company: { _id: company1, name: 'SME Corp' },
          },
        ]),
    };
    const followModel = { find: () => makeQuery([]) };
    const mailService = {
      send: async (to: string, subject: string, html: string) => {
        sentEmails.push({ to, subject, html });
        return { success: true };
      },
    };
    const cfg = { get: () => 'http://localhost:3000' };

    const service = new NotificationsService(
      userModel as never,
      jobModel as never,
      followModel as never,
      mailService as never,
      cfg as never,
    );

    const summary = await service.sendNewJobsDigest(24);
    assert.deepEqual(summary, { candidates: 1, recentJobs: 1, emailsSent: 1 });
    assert.equal(sentEmails.length, 1);
    assert.equal(sentEmails[0].html.includes('<script>'), false);
    assert.equal(sentEmails[0].html.includes('&lt;script&gt;'), true);
  });

  it('RecruiterPremiumService revokes remaining posts ONLY for expired packages (unused & partially used) and keeps active packages intact', async () => {
    const companyId = new Types.ObjectId();
    const now = Date.now();

    interface FakePkgOrder {
      _id: string;
      company: Types.ObjectId;
      paymentStatus: string;
      endAt: Date;
      remainingPosts: number;
      expiredUnusedPosts?: number;
      expiredAt?: Date;
      package: { _id: string; name: string; price: number; durationDays: number; postLimit: number };
    }

    const orders: FakePkgOrder[] = [
      // Gói 1: Đã hết hạn, chưa dùng tin nào (còn nguyên 10/10) -> phải bị trừ hết 10 tin về 0
      {
        _id: 'ord-expired-unused',
        company: companyId,
        paymentStatus: 'success',
        endAt: new Date(now - 3600_000),
        remainingPosts: 10,
        expiredUnusedPosts: 0,
        package: { _id: 'pkg-1', name: 'Gói Cơ Bản SME', price: 299000, durationDays: 30, postLimit: 10 },
      },
      // Gói 2: Đã hết hạn, đã dùng một phần nhưng vẫn còn dư 35/50 -> phải bị trừ hết 35 tin về 0
      {
        _id: 'ord-expired-partial',
        company: companyId,
        paymentStatus: 'success',
        endAt: new Date(now - 86400_000),
        remainingPosts: 35,
        expiredUnusedPosts: 0,
        package: { _id: 'pkg-2', name: 'Gói Doanh Nghiệp Pro', price: 1499000, durationDays: 90, postLimit: 50 },
      },
      // Gói 3: Vẫn còn hạn sử dụng (còn 7/15) -> phải giữ nguyên vẹn 7 tin
      {
        _id: 'ord-active',
        company: companyId,
        paymentStatus: 'success',
        endAt: new Date(now + 15 * 86400_000),
        remainingPosts: 7,
        expiredUnusedPosts: 0,
        package: { _id: 'pkg-3', name: 'Gói Tăng Tốc', price: 699000, durationDays: 30, postLimit: 15 },
      },
    ];

    const premiumModel = {
      find: (filter: { endAt?: { $lte?: Date; $gt?: Date }; remainingPosts?: { $gt?: number } }) => {
        const res = orders.filter((o) => {
          if (o.paymentStatus !== 'success') return false;
          if (filter.endAt?.$lte && o.endAt.getTime() > filter.endAt.$lte.getTime()) return false;
          if (filter.endAt?.$gt && o.endAt.getTime() <= filter.endAt.$gt.getTime()) return false;
          if (filter.remainingPosts?.$gt !== undefined && o.remainingPosts <= filter.remainingPosts.$gt) return false;
          return true;
        });
        return makeQuery(res);
      },
      updateOne: (
        filter: { _id: string; endAt?: { $lte?: Date; $gt?: Date }; remainingPosts?: { $gt?: number } },
        update: { $set?: Partial<FakePkgOrder>; $inc?: { remainingPosts?: number } },
      ) => {
        const target = orders.find((o) => o._id === filter._id);
        let modifiedCount = 0;
        if (target) {
          const okLte = !filter.endAt?.$lte || target.endAt.getTime() <= filter.endAt.$lte.getTime();
          const okGt = !filter.endAt?.$gt || target.endAt.getTime() > filter.endAt.$gt.getTime();
          const okRem = filter.remainingPosts?.$gt === undefined || target.remainingPosts > filter.remainingPosts.$gt;
          if (okLte && okGt && okRem) {
            if (update.$set) Object.assign(target, update.$set);
            if (update.$inc?.remainingPosts) target.remainingPosts += update.$inc.remainingPosts;
            modifiedCount = 1;
          }
        }
        return makeQuery({ modifiedCount });
      },
      countDocuments: async () => orders.filter((o) => o.paymentStatus === 'success').length,
    };

    const service = new RecruiterPremiumService(
      premiumModel as never,
      { findOptionalByUser: async () => ({ _id: companyId }) } as never,
    );

    const ent = await service.getCompanyEntitlements(companyId, 0);

    // Hai gói hết hạn bị thu hồi sạch số tin còn dư (10 và 35 -> về 0)
    assert.equal(orders[0].remainingPosts, 0);
    assert.equal(orders[0].expiredUnusedPosts, 10);
    assert.equal(orders[1].remainingPosts, 0);
    assert.equal(orders[1].expiredUnusedPosts, 35);

    // Gói còn hạn giữ nguyên 7 tin, không bị ảnh hưởng
    assert.equal(orders[2].remainingPosts, 7);
    assert.equal(orders[2].expiredUnusedPosts, 0);

    // Tổng hạn mức khả dụng của doanh nghiệp chỉ còn đúng 7 tin của gói còn hạn
    assert.equal(ent.active, true);
    assert.equal(ent.activePackagesCount, 1);
    assert.equal(ent.totalRemainingPosts, 7);
    assert.equal(ent.effectiveRemainingPosts, 7);

    // Kiểm tra hoàn lượt (refund) không bao giờ cộng lại lượt cho gói đã hết hạn
    await service.refundPostQuota('ord-expired-unused');
    assert.equal(orders[0].remainingPosts, 0);
  });
});
