'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Alert, Button, message } from 'antd';
import { CrownOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import EmployerNav from '@/components/employer/EmployerNav';
import JobEditorForm from '@/components/employer/JobEditorForm';
import { getErrorMessage } from '@/lib/error';
import { employerService } from '@/services/employer.service';
import { jobsService } from '@/services/jobs.service';

export default function EmployerNewJobPage() {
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
      message.success('Đã đăng tin tuyển dụng! Tin đang chờ Quản trị viên xét duyệt.');
      router.push('/employer/jobs');
    },
    onError: (err) => message.error(getErrorMessage(err, 'Không thể đăng tin tuyển dụng')),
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
        Đăng tin tuyển dụng mới
      </h1>

      {activeSub && quotaExhausted && (
        <Alert
          type="warning"
          showIcon
          icon={<CrownOutlined />}
          style={{ marginBottom: 18, borderRadius: 12 }}
          message={
            activeSub.active
              ? 'Đã sử dụng hết số lượt đăng tin của gói hiện tại'
              : activeSub.hasEverPurchased
                ? 'Gói dịch vụ đăng tin đã hết hạn'
                : `Đã sử dụng hết ${activeSub.freeQuotaTotal ?? 2} lượt đăng tin miễn phí khởi tạo`
          }
          description="Vui lòng mua thêm lượt đăng hoặc nâng cấp gói dịch vụ để tiếp tục đăng tin tuyển dụng mới."
          action={
            <Link href="/employer/upgrade">
              <Button type="primary">Mua thêm / Nâng cấp gói</Button>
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
              ? `Hạn mức khả dụng: Còn ${remainingPosts} lượt đăng tin (${activePackageName || 'Gói Premium'} — mỗi tin đăng mới trừ 1 lượt).`
              : `Đang sử dụng hạn mức dùng thử khởi tạo: Còn ${remainingPosts}/${activeSub.freeQuotaTotal ?? 2} lượt đăng tin miễn phí.`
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
