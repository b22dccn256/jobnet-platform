'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Button, message } from 'antd';
import { CrownOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import EmployerNav from '@/components/employer/EmployerNav';
import JobEditorForm from '@/components/employer/JobEditorForm';
import { getErrorMessage } from '@/lib/error';
import { useLanguage } from '@/providers/LanguageProvider';
import { employerService } from '@/services/employer.service';
import { jobsService } from '@/services/jobs.service';

export default function EmployerNewJobPage() {
  const { tr } = useLanguage();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: activeSub } = useQuery({
    queryKey: ['activePremium'],
    queryFn: () => employerService.getActivePremium(),
  });

  const createMutation = useMutation({
    mutationFn: jobsService.createJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['myEmployerJobs'] });
      queryClient.invalidateQueries({ queryKey: ['employerJobsSummary'] });
      queryClient.invalidateQueries({ queryKey: ['activePremium'] });
      queryClient.invalidateQueries({ queryKey: ['myPremiumOrders'] });
      message.success(
        tr(
          'Đã đăng tin tuyển dụng! Tin đang chờ Quản trị viên xét duyệt.',
          'Job posted! Waiting for admin approval.',
        ),
      );
      router.push('/employer/jobs');
    },
    onError: (err) => message.error(getErrorMessage(err, tr('Không thể đăng tin tuyển dụng', 'Could not post job'))),
  });

  const remainingPosts =
    activeSub?.effectiveRemainingPosts ??
    (activeSub?.active ? activeSub.subscription?.remainingPosts ?? 0 : undefined);
  const quotaExhausted = remainingPosts !== undefined && remainingPosts <= 0;

  const activePackageName =
    activeSub?.subscription?.package && typeof activeSub.subscription.package === 'object'
      ? activeSub.subscription.package.name
      : null;

  return (
    <div className="container section">
      <EmployerNav />
      <h1 className="section__title" style={{ marginBottom: 16 }}>
        {tr('Đăng tin tuyển dụng mới', 'Post a New Job')}
      </h1>

      {activeSub && quotaExhausted && (
        <Alert
          type="warning"
          showIcon
          icon={<CrownOutlined />}
          style={{ marginBottom: 18, borderRadius: 12 }}
          message={
            activeSub.active
              ? tr('Đã sử dụng hết số lượt đăng tin của gói hiện tại', 'You have used all job posting credits in your current plan')
              : activeSub.hasEverPurchased
                ? tr('Gói dịch vụ đăng tin đã hết hạn', 'Your subscription plan has expired')
                : tr(
                    `Đã sử dụng hết ${activeSub.freeQuotaTotal ?? 2} lượt đăng tin miễn phí khởi tạo`,
                    `You have used all ${activeSub.freeQuotaTotal ?? 2} free starter job posts`,
                  )
          }
          description={tr(
            'Vui lòng mua thêm lượt đăng hoặc nâng cấp gói dịch vụ để tiếp tục đăng tin tuyển dụng mới.',
            'Please purchase additional credits or upgrade your plan to continue posting jobs.',
          )}
          action={
            <Link href="/employer/upgrade">
              <Button type="primary">{tr('Mua thêm / Nâng cấp gói', 'Buy / Upgrade plan')}</Button>
            </Link>
          }
        />
      )}

      {activeSub && !quotaExhausted && remainingPosts !== undefined && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 18, borderRadius: 12 }}
          message={
            activeSub.active
              ? tr(
                  `Hạn mức khả dụng: Còn ${remainingPosts} lượt đăng tin (${activePackageName || 'Gói Premium'} — mỗi tin đăng mới trừ 1 lượt).`,
                  `Available quota: ${remainingPosts} job posts remaining (${activePackageName || 'Premium Plan'} — each new post uses 1 credit).`,
                )
              : tr(
                  `Đang sử dụng hạn mức dùng thử khởi tạo: Còn ${remainingPosts}/${activeSub.freeQuotaTotal ?? 2} lượt đăng tin miễn phí.`,
                  `Using starter free quota: ${remainingPosts}/${activeSub.freeQuotaTotal ?? 2} free posts remaining.`,
                )
          }
        />
      )}

      <JobEditorForm
        submitting={createMutation.isPending}
        disabled={quotaExhausted}
        onSubmit={(payload) => createMutation.mutate(payload)}
      />
    </div>
  );
}
